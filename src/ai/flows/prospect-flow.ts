
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { PreliminaryAnalysisSchema, type PreliminaryAnalysis, ProspectCandidateSchema, type ProspectCandidate, ProspectOutputSchema, type ProspectOutput } from '@/lib/types';
import { findCompaniesTool, getCompanyWebsiteContentTool } from '../tools/prospecting-tools';
import { v4 as uuidv4 } from 'uuid';

const ProspectInputSchema = z.object({
  query: z.string().describe("La descripción en lenguaje natural del perfil de cliente ideal a buscar."),
  region: z.string().describe("La región geográfica para la búsqueda, ej: 'Madrid', 'Toda España'."),
});
export type ProspectInput = z.infer<typeof ProspectInputSchema>;

const preliminaryAnalysisPrompt = ai.definePrompt({
  name: 'preliminaryAnalysisPrompt',
  model: 'googleai/gemini-2.5-pro',
  tools: [],
  input: {
    schema: z.object({
        companyName: z.string(),
        websiteContent: z.string(),
    }),
  },
  output: {
    format: 'json',
    schema: PreliminaryAnalysisSchema,
  },
  prompt: `Eres un analista de negocio para una empresa de logística. Tu única tarea es realizar un análisis preliminar y rápido del contenido de la web de una empresa para responder a 4 preguntas clave.

Empresa Candidata: {{companyName}}
Contenido de su Web:
"""
{{websiteContent}}
"""

Analiza el contenido y rellena TODOS los campos del siguiente esquema JSON. Sé estricto y preciso.
- madrid_operativo: ¿Hay alguna evidencia (dirección, mención de servicio) de que operen FÍSICAMENTE en Madrid? ('true', 'false', 'unknown').
- parcel_fit: ¿El producto que venden parece compatible con paquetería estándar (menos de 25kg, no industrial, no palets)? ('true', 'false', 'unknown').
- internacional: ¿Hay alguna evidencia (idiomas, envíos a otros países) de actividad internacional? ('true', 'false', 'unknown').
- exclusiones_detectadas: ¿Detectas ALGUNA de estas palabras o señales?: ADR, mercancía peligrosa, químicos, cadena de frío, refrigerado, palets, FTL, LTL, carga completa, industrial pesado. Responde solo 'true' o 'false'.
Genera una respuesta JSON válida.`,
});

function calculatePreliminaryScore(analysis: PreliminaryAnalysis): number {
    if (analysis.exclusiones_detectadas) {
        return 0;
    }

    let score = 0;

    // Madrid (0–40)
    if (analysis.madrid_operativo === 'true') {
        score += 40;
    } else if (analysis.madrid_operativo === 'unknown') {
        score += 15;
    }

    // Compatible paquetería estándar (0–45)
    if (analysis.parcel_fit === 'true') {
        score += 45;
    } else if (analysis.parcel_fit === 'unknown') {
        score += 20;
    }

    // Internacional (0–15)
    if (analysis.internacional === 'true') {
        score += 15;
    }

    return Math.min(score, 100); // Cap at 100
}

function getCandidateStatus(score: number): 'Cualificado' | 'Dudoso' | 'Descartado' {
    if (score >= 65) {
        return 'Cualificado';
    }
    if (score >= 50) {
        return 'Dudoso';
    }
    return 'Descartado';
}

const prospectLeadsFlow = ai.defineFlow(
  {
    name: 'prospectLeadsFlow',
    inputSchema: ProspectInputSchema,
    outputSchema: ProspectOutputSchema,
  },
  async (input) => {
    // Stage 1: Discovery - Find initial candidates
    const refinedQuery = `pymes y empresas de ${input.query}`;
    const initialCandidates = await findCompaniesTool({
        query: refinedQuery,
        region: input.region,
    });

    let candidates: ProspectCandidate[] = [];
    let rejectedLeads: z.infer<typeof ProspectOutputSchema.shape.report.shape.rejectedLeads.element>[] = [];

    // Stage 2: Preliminary Analysis
    for (const candidate of initialCandidates) {
        try {
            const websiteContent = await getCompanyWebsiteContentTool({ url: candidate.website });

            if (websiteContent.length < 150 || websiteContent.startsWith('Error:')) {
                rejectedLeads.push({
                    companyName: candidate.name,
                    websiteUrl: candidate.website,
                    reason: 'Contenido web insuficiente o inválido',
                    details: websiteContent.substring(0, 200),
                });
                continue;
            }

            const analysisResult = await preliminaryAnalysisPrompt({
                companyName: candidate.name,
                websiteContent: websiteContent,
            });
            
            const analysisOutput = analysisResult.output();
            if (!analysisOutput) {
                 rejectedLeads.push({
                    companyName: candidate.name,
                    websiteUrl: candidate.website,
                    reason: 'Análisis preliminar de IA fallido',
                    details: 'El modelo no devolvió una estructura de análisis válida.',
                });
                continue;
            }
            
            const preliminaryScore = calculatePreliminaryScore(analysisOutput);
            const status = getCandidateStatus(preliminaryScore);

            const prospectCandidate: ProspectCandidate = {
              id: uuidv4(),
              empresa: candidate.name,
              web: candidate.website,
              preliminaryScore,
              status,
              analysis: analysisOutput,
            }

            if (status === 'Descartado') {
                 rejectedLeads.push({
                    companyName: candidate.name,
                    websiteUrl: candidate.website,
                    reason: analysisOutput.exclusiones_detectadas ? 'Criterio de Exclusión Detectado' : `Score bajo (${preliminaryScore})`,
                    details: `Score: ${preliminaryScore}. Madrid: ${analysisOutput.madrid_operativo}, Parcel Fit: ${analysisOutput.parcel_fit}, Internacional: ${analysisOutput.internacional}, Exclusiones: ${analysisOutput.exclusiones_detectadas}`,
                });
            } else {
              candidates.push(prospectCandidate);
            }
            
        } catch (error: any) {
            console.error(`[prospectLeadsFlow] Error processing candidate ${candidate.name}:`, error);
            rejectedLeads.push({
                companyName: candidate.name,
                websiteUrl: candidate.website,
                reason: 'Error durante el análisis del agente',
                details: error.message || String(error),
            });
        }
    }

    const qualifiedCount = candidates.filter(c => c.status === 'Cualificado').length;
    const doubtfulCount = candidates.filter(c => c.status === 'Dudoso').length;
    
    return {
        candidates: candidates.sort((a, b) => b.preliminaryScore - a.preliminaryScore),
        report: {
            candidateCount: initialCandidates.length,
            qualifiedCount: qualifiedCount,
            doubtfulCount: doubtfulCount,
            rejectedCount: rejectedLeads.length,
            rejectedLeads: rejectedLeads,
        },
    };
  }
);

// Wrapper function to be exported
export async function prospectLeads(input: ProspectInput): Promise<ProspectOutput> {
    return await prospectLeadsFlow(input);
}

    