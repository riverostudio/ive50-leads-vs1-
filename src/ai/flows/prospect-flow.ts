'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { PreliminaryAnalysisSchema, type PreliminaryAnalysis, ProspectCandidateSchema, type ProspectCandidate, ProspectOutputSchema, type ProspectOutput } from '@/lib/types';
import { findCompaniesTool, getCompanyWebsiteContentTool } from '../tools/prospecting-tools';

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
        companyTypes: z.array(z.string()),
    }),
  },
  output: {
    format: 'json',
    schema: z.object({
        parcel_fit: PreliminaryAnalysisSchema.shape.parcel_fit,
        internacional: PreliminaryAnalysisSchema.shape.internacional,
        exclusiones_detectadas: PreliminaryAnalysisSchema.shape.exclusiones_detectadas,
    })
  },
  prompt: `Eres un analista de negocio para una empresa de logística. Tu única tarea es realizar un análisis preliminar y rápido del contenido de la web de una empresa y sus tipos de negocio para responder a 3 preguntas clave.

Empresa Candidata: {{companyName}}
Tipos de Negocio: {{jsonStringify companyTypes}}
Contenido de su Web:
"""
{{websiteContent}}
"""

Analiza el contenido y rellena TODOS los campos del siguiente esquema JSON. Sé estricto y preciso.
- parcel_fit: ¿El producto que venden parece compatible con paquetería estándar (menos de 25kg, no industrial, no palets)? ('true', 'false', 'unknown').
- internacional: ¿Hay alguna evidencia (idiomas, envíos a otros países) de actividad internacional? ('true', 'false', 'unknown').
- exclusiones_detectadas: Basado en el CONTENIDO de la web, ¿detectas ALGUNA de estas palabras o señales?: ADR, mercancía peligrosa, químicos, cadena de frío, refrigerado, palets, FTL, LTL, carga completa, industrial pesado. Responde solo 'true' o 'false'.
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

function getCandidateStatus(score: number, ko: boolean): 'Cualificado' | 'Dudoso' | 'Descartado' {
    if (ko) return 'Descartado';
    if (score >= 65) return 'Cualificado';
    if (score >= 50) return 'Dudoso';
    return 'Descartado';
}

const exclusionTypes = [
    'freight_forwarding_agency', 'moving_company', 'storage', 
    'trucking_company', 'shipping_and_mailing_service'
];

const prospectLeadsFlow = ai.defineFlow(
  {
    name: 'prospectLeadsFlow',
    inputSchema: ProspectInputSchema,
    outputSchema: ProspectOutputSchema,
  },
  async (input) => {
    // Stage 1: Discovery - Find initial candidates using Google Places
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
            // 2.1: Determine Madrid operativo deterministically
            let madrid_operativo: 'true' | 'false' | 'unknown' = 'unknown';
            if (candidate.address) {
                madrid_operativo = candidate.address.toLowerCase().includes('madrid') ? 'true' : 'false';
            }

            // 2.2: First pass on exclusions from Places types
            let ko_from_types = candidate.types.some(type => exclusionTypes.includes(type));

            let analysis: PreliminaryAnalysis;

            // 2.3: Website-based analysis (if website exists)
            if (candidate.website) {
                const websiteContent = await getCompanyWebsiteContentTool({ url: candidate.website });

                if (websiteContent.length < 150 || websiteContent.startsWith('Error:')) {
                    // Website content is invalid, rely only on deterministic data
                     analysis = {
                        madrid_operativo,
                        parcel_fit: 'unknown',
                        internacional: 'unknown',
                        exclusiones_detectadas: ko_from_types,
                     };
                } else {
                    // Website content is valid, run AI analysis
                    const aiAnalysisResult = await preliminaryAnalysisPrompt({
                        companyName: candidate.name,
                        websiteContent: websiteContent,
                        companyTypes: candidate.types
                    });

                    const aiOutput = aiAnalysisResult.output();
                    if (!aiOutput) {
                        throw new Error('El modelo de IA no devolvió un análisis válido.');
                    }

                    analysis = {
                        madrid_operativo,
                        parcel_fit: aiOutput.parcel_fit,
                        internacional: aiOutput.internacional,
                        exclusiones_detectadas: ko_from_types || aiOutput.exclusiones_detectadas,
                    };
                }
            } else {
                 // No website, rely only on deterministic data
                 analysis = {
                    madrid_operativo,
                    parcel_fit: 'unknown',
                    internacional: 'unknown',
                    exclusiones_detectadas: ko_from_types,
                 };
            }
            
            const preliminaryScore = calculatePreliminaryScore(analysis);
            const status = getCandidateStatus(preliminaryScore, analysis.exclusiones_detectadas);

            const prospectCandidate: ProspectCandidate = {
              id: candidate.id, // Use Place ID as the unique ID
              empresa: candidate.name,
              web: candidate.website,
              preliminaryScore,
              status,
              analysis,
              address: candidate.address,
              phone: candidate.phone,
              mapsUrl: candidate.mapsUrl,
              types: candidate.types,
              businessStatus: candidate.businessStatus,
              rating: candidate.rating,
              userRatingCount: candidate.userRatingCount,
            }

            if (status === 'Descartado') {
                 rejectedLeads.push({
                    companyName: candidate.name,
                    websiteUrl: candidate.website || undefined,
                    reason: analysis.exclusiones_detectadas ? 'Criterio de Exclusión Detectado' : `Score bajo (${preliminaryScore})`,
                    details: `Score: ${preliminaryScore}. Madrid: ${analysis.madrid_operativo}, Parcel Fit: ${analysis.parcel_fit}, Internacional: ${analysis.internacional}, Exclusiones: ${analysis.exclusiones_detectadas}`,
                });
            } else {
              candidates.push(prospectCandidate);
            }
            
        } catch (error: any) {
            console.error(`[prospectLeadsFlow] Error processing candidate ${candidate.name}:`, error);
            rejectedLeads.push({
                companyName: candidate.name,
                websiteUrl: candidate.website || undefined,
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
