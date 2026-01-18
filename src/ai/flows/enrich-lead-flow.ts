
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { getCompanyWebsiteContentTool } from '../tools/prospecting-tools';
import { initializeServerApp } from '@/firebase/server-init';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { type Lead, LeadEnrichmentSchema, EnrichLeadInputSchema, type EnrichLeadInput, type LeadEnrichment } from '@/lib/types';


// --- Schemas for Sequential Analysis ---

const BusinessAnalysisSchema = LeadEnrichmentSchema.pick({
    resumen: true,
    icpFit: true,
    evidencias: true,
    logistica: true,
    exclusiones: true,
    pesoVolumetrico: true,
    saturacion: true,
    estadoOperativo: true,
    contactabilidad: true,
    callPrep: true,
    fuentes: true,
});
type BusinessAnalysis = z.infer<typeof BusinessAnalysisSchema>;

const FinancialAnalysisSchema = LeadEnrichmentSchema.pick({
    metricasFinancieras: true,
});
type FinancialAnalysis = z.infer<typeof FinancialAnalysisSchema>;

const RiskAndScoreSchema = LeadEnrichmentSchema.pick({
    metricasRiesgo: true,
    score: true,
    scoreBreakdown: true,
    decision: true,
});
type RiskAndScore = z.infer<typeof RiskAndScoreSchema>;


// --- Prompts for Each Phase ---

const businessAnalysisPrompt = ai.definePrompt({
  name: 'businessAnalysisPrompt',
  model: 'googleai/gemini-2.5-pro',
  input: { schema: z.object({ companyName: z.string(), websiteContent: z.string() }) },
  output: { format: 'json', schema: BusinessAnalysisSchema },
  prompt: `Eres un analista de desarrollo de negocio para una empresa de logística.
Tu tarea es realizar un análisis profundo de la web de un lead.

Empresa: {{companyName}}
Contenido Web (primeras 15000 palabras):
"""
{{websiteContent}}
"""

Analiza el contenido y rellena TODOS los campos del esquema JSON para el perfil de negocio:
resumen, icpFit, evidencias, logistica, exclusiones, pesoVolumetrico, saturacion, estadoOperativo, contactabilidad, callPrep, y fuentes.
Es vital que la respuesta JSON contenga todas las claves definidas en el esquema, incluso si el valor es nulo o no encuentras información.`,
});

const financialAnalysisPrompt = ai.definePrompt({
  name: 'financialAnalysisPrompt',
  model: 'googleai/gemini-2.5-pro',
  input: { schema: z.object({ companyName: z.string(), businessAnalysis: BusinessAnalysisSchema }) },
  output: { format: 'json', schema: FinancialAnalysisSchema },
  prompt: `Eres un analista financiero. Basado en el nombre de la empresa y su perfil de negocio, infiere sus métricas financieras.
No tienes acceso a datos privados, así que estima basándote en el tamaño percibido, sector y escala operativa del lead.

Empresa: {{companyName}}
Análisis de Negocio:
{{jsonStringify businessAnalysis}}

Rellena TODOS los campos del esquema JSON para las métricas financieras. Sé realista en tus estimaciones.`,
});

const riskAndScorePrompt = ai.definePrompt({
  name: 'riskAndScorePrompt',
  model: 'googleai/gemini-2.5-pro',
  input: { schema: z.object({ companyName: z.string(), fullAnalysis: BusinessAnalysisSchema.merge(FinancialAnalysisSchema) }) },
  output: { format: 'json', schema: RiskAndScoreSchema },
  prompt: `Eres un experto en calificación de leads y evaluación de riesgos.
Con el análisis completo de negocio y financiero de una empresa, tu tarea es realizar el análisis de riesgo final y calcular el score definitivo.

Empresa: {{companyName}}
Análisis Completo:
{{jsonStringify fullAnalysis}}

Realiza estas tareas:
1.  Rellena TODOS los campos del esquema JSON para las métricas de riesgo.
2.  Calcula el 'score' final de 0 a 100, ponderando todos los datos disponibles (negocio, financiero, riesgo).
3.  Crea el 'scoreBreakdown' que justifique el score.
4.  Escribe la 'decision.razon' final.`,
});


const enrichLeadFlow = ai.defineFlow(
  {
    name: 'enrichLeadFlow',
    inputSchema: EnrichLeadInputSchema,
    outputSchema: z.void(), // The flow updates Firestore directly
  },
  async ({ leadId }) => {
    const { firestore } = initializeServerApp();
    const leadRef = doc(firestore, 'leads', leadId);

    const logEvent = async (step: string, summary: string, progress: number, error?: boolean) => {
        const logEntry = { timestamp: new Date().toISOString(), step, summary, error: !!error };
        const currentSnap = await getDoc(leadRef);
        const currentLog = currentSnap.data()?.enrichmentLog || [];
        await updateDoc(leadRef, {
            enrichmentLog: [...currentLog, logEntry],
            enrichmentProgress: progress,
            enrichmentStep: step,
        });
    };

    try {
        // Step 0: Preparation
        await updateDoc(leadRef, {
            enrichmentStatus: 'running',
            enrichmentProgress: 0,
            enrichmentLog: [],
        });
        await logEvent("Preparación", "Iniciando proceso de investigación por fases.", 5);

        const leadSnap = await getDoc(leadRef);
        if (!leadSnap.exists()) {
            throw new Error(`Lead with ID ${leadId} not found.`);
        }
        const lead = leadSnap.data() as Lead;

        if (!lead.web) {
            throw new Error(`Lead ${leadId} no tiene una web para analizar.`);
        }

        // --- FASE 1: ANÁLISIS DE NEGOCIO ---
        await logEvent("Fase 1: Negocio", "La IA está analizando el modelo de negocio desde la web.", 15);
        const websiteContent = await getCompanyWebsiteContentTool({ url: lead.web });
        if (websiteContent.textContent.length < 150 || websiteContent.textContent.startsWith('Error:')) {
            throw new Error(`No se pudo obtener contenido válido de ${lead.web}.`);
        }

        const businessResult = await businessAnalysisPrompt({
            companyName: lead.empresa,
            websiteContent: websiteContent.textContent.substring(0, 25000), // Increased limit slightly
        });

        if (!businessResult.output) {
            throw new Error("Fase 1 (Negocio) fallida: La IA no devolvió una estructura válida.");
        }
        const businessAnalysis = BusinessAnalysisSchema.parse(businessResult.output);
        await updateDoc(leadRef, businessAnalysis as any);
        await logEvent("Fase 1: Negocio", "Análisis de negocio guardado.", 40);

        // --- FASE 2: ANÁLISIS FINANCIERO ---
        await logEvent("Fase 2: Financiero", "La IA está estimando las métricas financieras.", 50);
        const financialResult = await financialAnalysisPrompt({
            companyName: lead.empresa,
            businessAnalysis,
        });
        if (!financialResult.output) {
            throw new Error("Fase 2 (Financiero) fallida: La IA no devolvió una estructura válida.");
        }
        const financialAnalysis = FinancialAnalysisSchema.parse(financialResult.output);
        await updateDoc(leadRef, financialAnalysis as any);
        await logEvent("Fase 2: Financiero", "Métricas financieras guardadas.", 70);

        // --- FASE 3: ANÁLISIS DE RIESGO Y SCORE FINAL ---
        await logEvent("Fase 3: Riesgo y Score", "La IA está evaluando el riesgo y calculando el score final.", 80);
        const fullAnalysis = { ...businessAnalysis, ...financialAnalysis };
        const riskAndScoreResult = await riskAndScorePrompt({
            companyName: lead.empresa,
            fullAnalysis,
        });
        if (!riskAndScoreResult.output) {
            throw new Error("Fase 3 (Riesgo y Score) fallida: La IA no devolvió una estructura válida.");
        }
        const riskAndScore = RiskAndScoreSchema.parse(riskAndScoreResult.output);
        await updateDoc(leadRef, riskAndScore as any);
        await logEvent("Fase 3: Riesgo y Score", "Score y riesgo final guardados.", 95);


        // --- FINALIZACIÓN ---
        await updateDoc(leadRef, {
            enriquecidoEn: new Date().toISOString(),
            enrichmentStatus: 'done' as const,
            enrichmentProgress: 100,
            enrichmentStep: 'Completado',
        });
        await logEvent("Finalizado", "Proceso de enriquecimiento completado con éxito.", 100);

    } catch (e: any) {
        await logEvent("Error", e.message, 100, true);
        await updateDoc(leadRef, {
            enrichmentStatus: 'error',
            enrichmentStep: 'Error',
        });
        console.error(`[enrichLeadFlow] Error processing lead ${leadId}:`, e);
        // Re-throw the error so the calling action knows it failed
        throw e;
    }
  }
);


export async function runLeadEnrichmentFlow(input: EnrichLeadInput): Promise<void> {
    await enrichLeadFlow(input);
}
