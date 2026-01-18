
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { getCompanyWebsiteContentTool } from '../tools/prospecting-tools';
import { initializeServerApp } from '@/firebase/server-init';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { type Lead, LeadEnrichmentSchema, EnrichLeadInputSchema, type EnrichLeadInput, type LeadEnrichment } from '@/lib/types';


const enrichLeadPrompt = ai.definePrompt({
  name: 'enrichLeadPrompt',
  model: 'googleai/gemini-2.5-pro',
  input: {
    schema: z.object({
        companyName: z.string(),
        websiteContent: z.string(),
        currentLeadData: LeadEnrichmentSchema.partial(),
    }),
  },
  output: {
    format: 'json',
    schema: LeadEnrichmentSchema,
  },
  prompt: `Eres un analista de desarrollo de negocio (Business Development) para una empresa de logística y paquetería llamada Hive50.
Tu tarea es tomar un lead pre-cualificado y realizar un análisis profundo de su web para enriquecerlo con inteligencia comercial.

Empresa Candidata: {{companyName}}
Contenido de su Web (primeras 15000 palabras):
"""
{{websiteContent}}
"""

Analiza el contenido y rellena TODOS y CADA UNO de los campos del esquema JSON proporcionado. Es de vital importancia que la respuesta JSON contenga todas las claves definidas en el esquema, incluso si el valor es nulo o no has encontrado información. No omitas ninguna sección, objeto o campo.

- score: Recalcula el score de 0 a 100 basado en TODA la información que tienes ahora. Un e-commerce con volumen y financieramente sano debería tener un score alto.
- scoreBreakdown: Desglosa el impacto de los factores clave en el score final.
- decision.razon: Una frase corta y directa que justifique el NUEVO score.
- resumen.que_hace: Descripción detallada de lo que hace la empresa.
- resumen.por_que_encaja: ¿Por qué, tras el análisis profundo, sigue siendo un buen lead para una empresa de logística?
- resumen.riesgos: ¿Qué nuevos riesgos o problemas has detectado (competencia, producto, logísticos)?
- icpFit: Evalúa si cumple los criterios de Perfil de Cliente Ideal (ICP).
- evidencias: Busca señales digitales concretas en la web.
- logistica: Infiere detalles sobre su operación logística.
- exclusiones: Detecta si cumple algún criterio de exclusión claro.
- callPrep: Investiga a fondo para sugerir un contacto (puesto o persona), un guion de llamada y el perfil de LinkedIn de la empresa.
- fuentes: Genera una lista de URLs importantes encontradas en el sitio.

Genera una respuesta JSON válida y COMPLETA que se ajuste perfectamente al esquema proporcionado.`,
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
        // We need to fetch the document inside this function to get the most recent log.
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
        await logEvent("Preparación", "Iniciando proceso de investigación.", 5);

        const leadSnap = await getDoc(leadRef);
        if (!leadSnap.exists()) {
            throw new Error(`Lead with ID ${leadId} not found.`);
        }
        const lead = leadSnap.data() as Lead;

        if (!lead.web) {
            throw new Error(`Lead ${leadId} no tiene una web para analizar.`);
        }
        await logEvent("Análisis Web", "Obteniendo contenido de la página web.", 20);

        // Step 1: Get Website Content
        const websiteContent = await getCompanyWebsiteContentTool({ url: lead.web });
        if (websiteContent.textContent.length < 150 || websiteContent.textContent.startsWith('Error:')) {
            throw new Error(`No se pudo obtener contenido válido de ${lead.web}. Contenido: ${websiteContent.textContent}`);
        }
        await logEvent("Análisis Web", "Contenido web obtenido con éxito.", 40);

        // Step 2: AI Analysis
        await logEvent("Análisis IA", "La IA está procesando el contenido.", 60);
        
        const { score, decision, resumen, icpFit, evidencias, logistica, exclusiones, callPrep } = lead;
        const currentLeadData = { score, decision, resumen, icpFit, evidencias, logistica, exclusiones, callPrep };

        const enrichmentResult = await enrichLeadPrompt({
            companyName: lead.empresa,
            websiteContent: websiteContent.textContent.substring(0, 15000), // Limit content size
            currentLeadData,
        });

        const enrichmentOutput = enrichmentResult.output;
        if (!enrichmentOutput) {
            throw new Error('El modelo de IA no devolvió una respuesta.');
        }

        // Step 2.5: Validate AI Output
        const validation = LeadEnrichmentSchema.safeParse(enrichmentOutput);
        if (!validation.success) {
            console.error("AI output validation failed:", validation.error.issues);
            throw new Error(`La respuesta de la IA no tiene el formato esperado. Errores: ${validation.error.issues.map(i => i.path.join('.') + ': ' + i.message).join(', ')}`);
        }

        const validatedData = validation.data;
        await logEvent("Análisis IA", "Análisis de IA completado y validado.", 80);

        // Step 3: Save results
        const updatedData: LeadEnrichment & { enriquecidoEn: string; enrichmentStatus: 'done'; enrichmentProgress: number; enrichmentStep: string; } = {
            ...validatedData,
            enriquecidoEn: new Date().toISOString(),
            enrichmentStatus: 'done' as const,
            enrichmentProgress: 100,
            enrichmentStep: 'Completado',
        };

        await updateDoc(leadRef, updatedData);
        await logEvent("Finalizado", "Todos los datos han sido guardados.", 100);

    } catch (e: any) {
        await logEvent("Error", e.message, 100, true);
        await updateDoc(leadRef, {
            enrichmentStatus: 'error',
            enrichmentStep: 'Error',
        });
        console.error(`[enrichLeadFlow] Error processing lead ${leadId}:`, e);
        throw e;
    }
  }
);


export async function runLeadEnrichment(input: EnrichLeadInput): Promise<void> {
    await enrichLeadFlow(input);
}

    