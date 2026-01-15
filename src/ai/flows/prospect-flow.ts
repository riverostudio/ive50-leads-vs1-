
'use server';
/**
 * @fileOverview Flujo de IA para la prospección y cualificación de leads.
 * - prospectLeads: La función principal que orquesta la búsqueda y el análisis.
 */

import { ai } from '@/ai/genkit';
import { googleAI } from '@genkit-ai/google-genai';
import { z } from 'zod';
import { searchCompaniesTool, getWebsiteContentTool } from '../tools/prospecting-tools';
import { LeadSchema, type Lead } from '@/lib/types';
import { ProspectInputSchema, LeadAnalysisSchema, type ProspectInput, ProspectOutputSchema, type ProspectOutput } from '@/ai/types';


// Prompt para que la IA analice el contenido de una web y lo estructure
const leadAnalysisPrompt = ai.definePrompt({
    name: 'leadAnalysisPrompt',
    input: { schema: z.object({
        companyName: z.string(),
        websiteUrl: z.string(),
        sources: z.array(z.object({
            id: z.string(),
            url: z.string(),
            title: z.string(),
            excerpt: z.string(),
        }))
    })},
    output: { schema: LeadAnalysisSchema },
    // Se corrige la referencia al modelo para usar la forma robusta de Genkit
    model: googleAI.model('gemini-1.5-pro'),
    prompt: `Actúa como un analista de negocio experto en cualificar leads para una empresa de logística en España.
    Tu única fuente de verdad es la información contenida en el array 'sources'. NO puedes usar conocimiento externo.
    Tu misión es rellenar todos los campos del esquema de salida (LeadSchema) para la empresa: {{{companyName}}}.

    INSTRUCCIONES CRÍTICAS:
    1.  **Basado en Fuentes:** Rellena cada campo del LeadSchema usando ÚNICAMENTE la información de 'sources'.
    2.  **Trazabilidad:** Para cada métrica que rellenes, añade su 'evidenceIds' apuntando al 'id' de la fuente que lo justifica.
    3.  **No Inventes:** Si no encuentras evidencia para un campo en las fuentes, déjalo vacío o como 'unknown' según el schema. Es mejor dejar un campo vacío que inventar un dato.
    4.  **Score:** Calcula un 'score' de 0 a 100 basado en tu análisis 360°. Un score alto (+80) significa un encaje casi perfecto.
    5.  **Resumen y Guion:** Rellena los campos 'resumen' y 'callPrep' con un análisis conciso y un guion de llamada rápido.
    
    Analiza la empresa y devuelve el objeto Lead rellenado.`,
    config: {
        temperature: 0.1,
    }
});


// El flujo principal que orquesta todo el proceso
const prospectLeadsFlow = ai.defineFlow(
  {
    name: 'prospectLeadsFlow',
    inputSchema: ProspectInputSchema,
    outputSchema: ProspectOutputSchema,
  },
  async (input): Promise<ProspectOutput> => {
    // Parámetros de la búsqueda
    const candidateLimit = 10;
    const finalLimit = 4;
    const minFit = 0.65; // Umbral de calidad

    // Contadores para el reporte de diagnóstico
    let analyzedCount = 0;
    let rejectedLeads: { companyName: string; websiteUrl: string; reason: string; details?: string }[] = [];
    
    // SMOKE TEST: Verificar que el modelo de IA es accesible antes de empezar
    try {
        await ai.generate({
            model: googleAI.model('gemini-1.5-pro'),
            prompt: 'Test prompt',
            config: { temperature: 0 },
        });
    } catch (error) {
        console.error('[GeminiInvokeFailed] Smoke test failed:', error);
        const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
        return {
            leads: [],
            report: {
                candidateCount: 0,
                analyzedCount: 0,
                rejectedLeads: [{
                    companyName: 'N/A',
                    websiteUrl: 'N/A',
                    reason: 'MODEL_PREFLIGHT_FAILED',
                    details: errorMessage,
                }],
            }
        };
    }

    // 1. DESCUBRIR: Encontrar candidatos iniciales
    const candidates = await searchCompaniesTool({ ...input, limit: candidateLimit, existingDomains: [] });

    if (!candidates || candidates.length === 0) {
        return {
            leads: [],
            report: {
                candidateCount: 0,
                analyzedCount: 0,
                rejectedLeads: [],
            }
        };
    }

    // 2. INVESTIGAR Y ANALIZAR: Procesar cada candidato en paralelo
    const analysisPromises = candidates.map(async (candidate) => {
        try {
            // 2a. Obtener fuentes de la web del candidato
            const sources = await getWebsiteContentTool({ websiteUrl: candidate.websiteUrl, maxUrls: 3 });
            if (!sources || sources.length === 0) {
                rejectedLeads.push({ ...candidate, reason: 'No se pudo extraer contenido de la web.' });
                return null;
            }

            // El contador de analizados se incrementa aquí, porque la invocación a Gemini es inminente
            analyzedCount++;

            // 2b. Usar la IA para analizar las fuentes y estructurar el lead
            const { output } = await leadAnalysisPrompt({ 
                companyName: candidate.companyName,
                websiteUrl: candidate.websiteUrl,
                sources
            });

            if (!output) {
                rejectedLeads.push({ ...candidate, reason: 'Análisis de IA sin resultado válido.' });
                return null;
            }
            
            // Completar el objeto Lead con datos que la IA no genera
            const finalLead: Lead = {
                ...output,
                etapa: 'Nuevo',
                enriquecidoEn: new Date().toISOString(),
                fuentes: sources.map(s => ({...s, dato: s.excerpt})),
            };
            
            // 3. POST-PROCESADO EN CÓDIGO (Cálculo de Fit%)
            const icpMetrics = finalLead.icpFit ? Object.values(finalLead.icpFit) : [];
            const evaluatedMetrics = icpMetrics.filter(m => m?.value === true || m?.value === false);
            const positiveMetrics = evaluatedMetrics.filter(m => m?.value === true);
            const fitScore = evaluatedMetrics.length > 0 ? positiveMetrics.length / evaluatedMetrics.length : 0;

            if (fitScore < minFit) {
                rejectedLeads.push({ ...candidate, reason: `Fit Score bajo umbral`, details: `${(fitScore * 100).toFixed(0)}% < ${(minFit * 100)}%` });
                return null; // Descartar si no cumple el umbral
            }

            return finalLead;

        } catch (error) {
            console.error('[GeminiInvokeFailed]', error);
            const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
            rejectedLeads.push({ 
                ...candidate, 
                reason: 'Fallo al invocar modelo IA', 
                details: errorMessage 
            });
            return null;
        }
    });

    const analyzedLeads = (await Promise.all(analysisPromises)).filter((lead): lead is Lead => lead !== null);

    // 4. SELECCIÓN FINAL: Ordenar por score y devolver el objeto de salida completo
    const finalLeads = analyzedLeads
        .sort((a, b) => b.score - a.score)
        .slice(0, finalLimit);
        
    return {
        leads: finalLeads,
        report: {
            candidateCount: candidates.length,
            analyzedCount: analyzedCount,
            rejectedLeads: rejectedLeads,
        }
    };
  }
);

// Wrapper para llamar al flujo desde el cliente
export async function prospectLeads(input: ProspectInput): Promise<ProspectOutput> {
    return await prospectLeadsFlow(input);
}
