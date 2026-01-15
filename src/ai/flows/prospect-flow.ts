
'use server';
/**
 * @fileOverview Flujo de IA para la prospección y cualificación de leads.
 * - prospectLeads: La función principal que orquesta la búsqueda y el análisis.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit/zod';
import { searchCompaniesTool, getWebsiteContentTool } from '../tools/prospecting-tools';
import { LeadSchema, type Lead } from '@/lib/types';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase';

// Esquema de entrada para el flujo
export const ProspectInputSchema = z.object({
  queryText: z.string().describe("La descripción en lenguaje natural del lead a buscar."),
  comunidadAutonoma: z.string().describe("La comunidad autónoma de España donde buscar. 'Toda España' para buscar a nivel nacional."),
});
export type ProspectInput = z.infer<typeof ProspectInputSchema>;

const LeadAnalysisSchema = LeadSchema.omit({ enriquecidoEn: true, etapa: true, historial: true, proximaAccion: true });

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
    model: 'gemini-1.5-pro',
    config: {
        temperature: 0.1,
    }
});


// El flujo principal que orquesta todo el proceso
export const prospectLeadsFlow = ai.defineFlow(
  {
    name: 'prospectLeadsFlow',
    inputSchema: ProspectInputSchema,
    outputSchema: z.array(LeadSchema),
  },
  async (input) => {
    // Definimos los parámetros de la búsqueda.
    const candidateLimit = 10;
    const finalLimit = 4;
    const minFit = 0.65; // Umbral de calidad
    
    // Obtenemos los leads existentes para evitar duplicados
    const { firestore } = initializeFirebase();
    const leadsRef = collection(firestore, 'leads');
    const existingLeadsSnapshot = await getDocs(leadsRef);
    const existingDomains = existingLeadsSnapshot.docs.map(doc => {
        try {
            return new URL(doc.data().web).hostname.replace('www.', '');
        } catch {
            return null;
        }
    }).filter(Boolean);

    // 1. DESCUBRIR: Usar la herramienta para encontrar candidatos iniciales
    const candidates = await searchCompaniesTool({ ...input, limit: candidateLimit, existingDomains });

    if (!candidates || candidates.length === 0) {
        return [];
    }

    // 2. INVESTIGAR Y ANALIZAR: Procesar cada candidato en paralelo
    const analysisPromises = candidates.map(async (candidate) => {
        try {
            // 2a. Obtener fuentes de la web del candidato
            const sources = await getWebsiteContentTool({ websiteUrl: candidate.websiteUrl, maxUrls: 3 });
            if (!sources || sources.length === 0) return null;

            // 2b. Usar la IA para analizar las fuentes y estructurar el lead
            const { output } = await leadAnalysisPrompt({ 
                companyName: candidate.companyName,
                websiteUrl: candidate.websiteUrl,
                sources
            });
            if (!output) return null;
            
            // Completar el objeto Lead con datos que la IA no genera
            const finalLead: Lead = {
                ...output,
                etapa: 'Nuevo',
                enriquecidoEn: new Date().toISOString(),
                fuentes: sources.map(s => ({...s, dato: s.excerpt})), // compatibilidad
            };
            
            // 3. POST-PROCESADO EN CÓDIGO (Cálculo de Fit%)
            const icpMetrics = finalLead.icpFit ? Object.values(finalLead.icpFit) : [];
            const evaluatedMetrics = icpMetrics.filter(m => m?.value === true || m?.value === false);
            const positiveMetrics = evaluatedMetrics.filter(m => m?.value === true);
            const fitScore = evaluatedMetrics.length > 0 ? positiveMetrics.length / evaluatedMetrics.length : 0;

            if (fitScore < minFit) return null; // Descartar si no cumple el umbral

            return finalLead;

        } catch (error) {
            console.error(`Error processing candidate ${candidate.companyName}:`, error);
            return null;
        }
    });

    const analyzedLeads = (await Promise.all(analysisPromises)).filter((lead): lead is Lead => lead !== null);

    // 4. SELECCIÓN FINAL: Ordenar por score y devolver el límite final
    return analyzedLeads
        .sort((a, b) => b.score - a.score)
        .slice(0, finalLimit);
  }
);

// Wrapper para llamar al flujo desde el cliente
export async function prospectLeads(input: ProspectInput): Promise<Lead[]> {
    return await prospectLeadsFlow(input);
}
