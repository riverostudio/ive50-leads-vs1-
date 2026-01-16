
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { LeadSchema, type Lead, LeadAnalysisOutputSchema, type LeadAnalysisOutput, BoolOrUnknownString } from '@/lib/types';
import { findCompaniesTool, getCompanyWebsiteContentTool } from '../tools/prospecting-tools';
import { v4 as uuidv4 } from 'uuid';

const ProspectInputSchema = z.object({
  query: z.string().describe("La descripción en lenguaje natural del perfil de cliente ideal a buscar."),
  region: z.string().describe("La región geográfica para la búsqueda, ej: 'Madrid', 'Toda España'."),
});
export type ProspectInput = z.infer<typeof ProspectInputSchema>;

const RejectedLeadSchema = z.object({
  companyName: z.string(),
  websiteUrl: z.string().optional(),
  reason: z.string(),
  details: z.string().optional(),
});

const ProspectOutputSchema = z.object({
  leads: z.array(LeadSchema),
  report: z.object({
    candidateCount: z.number(),
    analyzedCount: z.number(),
    rejectedLeads: z.array(RejectedLeadSchema),
  }),
});
export type ProspectOutput = z.infer<typeof ProspectOutputSchema>;


const leadAnalysisPrompt = ai.definePrompt({
  name: 'leadAnalysisPrompt',
  model: 'googleai/gemini-2.5-pro',
  tools: [],
  input: {
    schema: z.object({
        userQuery: z.string(),
        companyName: z.string(),
        websiteContent: z.string(),
    }),
  },
  output: {
    format: 'json',
    schema: LeadAnalysisOutputSchema,
  },
  prompt: `Eres un analista de desarrollo de negocio (Business Development) para una empresa de logística y paquetería llamada Hive50.
Tu tarea es analizar el contenido de la web de una empresa candidata y determinar si es un buen lead para Hive50, basándote en la petición original del usuario.

Petición Original del Usuario: "{{userQuery}}"
Empresa Candidata: {{companyName}}
Contenido de su Web:
"""
{{websiteContent}}
"""

Analiza el contenido y rellena TODOS los campos del siguiente esquema JSON. Sé detallado y preciso.
- 'score' debe ser un número de 0 a 100, donde 100 es un encaje perfecto con la petición del usuario y los criterios de Hive50.
- 'decision.razon' debe ser una frase corta y directa que justifique el score.
- 'resumen.por_que_encaja' debe explicar por qué es un buen lead.
- 'resumen.riesgos' debe señalar posibles problemas.
- 'icpFit': Rellena el checklist. Si no tienes información, déjalo como 'unknown'. Incluye 'exclusiones_detectadas'.
- 'callPrep': Sugiere un contacto y un guion si encuentras información relevante.

Si la web no tiene suficiente información, el score debe ser bajo. Si es un claro "no encaja" (ej. no es una empresa, vende servicios, etc.), el score debe ser inferior a 40.
Genera una respuesta JSON válida que se ajuste al esquema proporcionado.`,
});


const prospectLeadsFlow = ai.defineFlow(
  {
    name: 'prospectLeadsFlow',
    inputSchema: ProspectInputSchema,
    outputSchema: ProspectOutputSchema,
  },
  async (input) => {
    // Stage 1: Discovery - Find initial candidates
    const candidates = await findCompaniesTool(input);

    let qualifiedLeads: Lead[] = [];
    let rejectedLeads: z.infer<typeof RejectedLeadSchema>[] = [];
    let analyzedCount = 0;

    // Stage 2: Analysis & Qualification - Analyze each candidate
    for (const candidate of candidates) {
        try {
            const websiteContent = await getCompanyWebsiteContentTool({ url: candidate.website });

            if (websiteContent.length < 200 || websiteContent.startsWith('Error:')) {
                rejectedLeads.push({
                    companyName: candidate.name,
                    websiteUrl: candidate.website,
                    reason: 'Contenido web insuficiente o inválido',
                    details: websiteContent.substring(0, 200),
                });
                continue;
            }

            const analysisResult = await leadAnalysisPrompt({
                userQuery: input.query,
                companyName: candidate.name,
                websiteContent: websiteContent,
            });
            
            analyzedCount++;
            const analysisOutput = analysisResult.output();

            if (analysisOutput) {
                // Defensive check to ensure all required nested objects are present
                if (!analysisOutput.decision || !analysisOutput.resumen || !analysisOutput.icpFit || !analysisOutput.callPrep) {
                    rejectedLeads.push({
                        companyName: candidate.name,
                        websiteUrl: candidate.website,
                        reason: 'Análisis de IA incompleto',
                        details: 'El modelo no devolvió todos los objetos esperados en la respuesta.',
                    });
                    continue; // Skip to the next candidate
                }

              // Merge the simplified AI output into the full Lead object
              const finalLead: Lead = {
                id: uuidv4(),
                empresa: candidate.name,
                web: candidate.website,
                etapa: 'Nuevo',
                score: analysisOutput.score,
                decision: {
                  razon: analysisOutput.decision.razon,
                  confianza: 'Media', // Default confidence
                },
                resumen: analysisOutput.resumen,
                icpFit: {
                  madrid_operativo: { value: analysisOutput.icpFit.madrid_operativo },
                  internacional: { value: analysisOutput.icpFit.internacional },
                  parcel_fit: { value: analysisOutput.icpFit.parcel_fit },
                  volumen_estimado: { value: analysisOutput.icpFit.volumen_estimado },
                  exclusiones_detectadas: analysisOutput.icpFit.exclusiones_detectadas,
                },
                callPrep: analysisOutput.callPrep,
              };

              // Qualification logic
              if (finalLead.icpFit?.exclusiones_detectadas) {
                  rejectedLeads.push({
                      companyName: candidate.name,
                      websiteUrl: candidate.website,
                      reason: 'Se detectó una señal de exclusión.',
                      details: analysisOutput.decision?.razon || 'Criterio de exclusión detectado por la IA.',
                  });
              } else if (finalLead.score < 65) {
                  rejectedLeads.push({
                      companyName: candidate.name,
                      websiteUrl: candidate.website,
                      reason: `Score (${finalLead.score}) inferior al umbral de 65.`,
                      details: analysisOutput.decision?.razon || 'El modelo consideró que no era un buen lead.',
                  });
              } else {
                  qualifiedLeads.push(finalLead);
              }
            } else {
               rejectedLeads.push({
                    companyName: candidate.name,
                    websiteUrl: candidate.website,
                    reason: 'Análisis de IA fallido',
                    details: 'El modelo no devolvió una estructura de lead válida.',
                });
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

    return {
        leads: qualifiedLeads,
        report: {
            candidateCount: candidates.length,
            analyzedCount: qualifiedLeads.length,
            rejectedLeads: rejectedLeads,
        },
    };
  }
);

// Wrapper function to be exported
export async function prospectLeads(input: ProspectInput): Promise<ProspectOutput> {
    return await prospectLeadsFlow(input);
}
