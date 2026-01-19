
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { getCompanyWebsiteContentTool } from '../tools/prospecting-tools';
import { initializeServerApp } from '@/firebase/server-init';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { type Lead, LeadEnrichmentSchema, EnrichLeadInputSchema, type EnrichLeadInput, type Fuente } from '@/lib/types';

// --- Schemas for Sequential Analysis ---

const BusinessProfileSchema = LeadEnrichmentSchema.pick({
    resumen: true,
    icpFit: true,
});
type BusinessProfile = z.infer<typeof BusinessProfileSchema>;

const OperationsAnalysisSchema = LeadEnrichmentSchema.pick({
    logistica: true,
    exclusiones: true,
    pesoVolumetrico: true,
    saturacion: true,
});
type OperationsAnalysis = z.infer<typeof OperationsAnalysisSchema>;

const DigitalEvidenceSchema = LeadEnrichmentSchema.pick({
    evidencias: true,
});
type DigitalEvidence = z.infer<typeof DigitalEvidenceSchema>;

const OperationalStatusSchema = LeadEnrichmentSchema.pick({
    estadoOperativo: true,
});
type OperationalStatus = z.infer<typeof OperationalStatusSchema>;


const ContactIntelligenceSchema = LeadEnrichmentSchema.pick({
    contactabilidad: true,
    callPrep: true,
});
type ContactIntelligence = z.infer<typeof ContactIntelligenceSchema>;

const SourcesAnalysisSchema = LeadEnrichmentSchema.pick({
    fuentes: true,
});
type SourcesAnalysis = z.infer<typeof SourcesAnalysisSchema>;

const FinancialAnalysisSchema = LeadEnrichmentSchema.pick({
    metricasFinancieras: true,
});
type FinancialAnalysis = z.infer<typeof FinancialAnalysisSchema>;

const RiskAndScoreSchema = LeadEnrichmentSchema.pick({
    score: true,
    scoreBreakdown: true,
    decision: true,
    metricasRiesgo: true,
});
type RiskAndScore = z.infer<typeof RiskAndScoreSchema>;


// --- Prompts for Each Phase ---

const businessProfilePrompt = ai.definePrompt({
  name: 'businessProfilePrompt',
  model: 'googleai/gemini-2.5-pro',
  input: { schema: z.object({ companyName: z.string(), websiteContent: z.string() }) },
  output: { format: 'json', schema: BusinessProfileSchema },
  prompt: `Analiza la web de la empresa y rellena el resumen de negocio y el perfil de cliente ideal (ICP fit).
Empresa: {{companyName}}
Contenido Web (primeras 25000 palabras):
"""
{{websiteContent}}
"""
Rellena TODOS los campos del esquema JSON: resumen, icpFit.`,
});

const operationsAnalysisPrompt = ai.definePrompt({
  name: 'operationsAnalysisPrompt',
  model: 'googleai/gemini-2.5-pro',
  input: { schema: z.object({ companyName: z.string(), websiteContent: z.string() }) },
  output: { format: 'json', schema: OperationsAnalysisSchema },
  prompt: `Analiza la web para entender la logística, exclusiones y saturación del mercado.
Empresa: {{companyName}}
Contenido Web (primeras 25000 palabras):
"""
{{websiteContent}}
"""
Rellena TODOS los campos del esquema JSON: logistica, exclusiones, pesoVolumetrico, saturacion.`,
});

const digitalEvidencePrompt = ai.definePrompt({
  name: 'digitalEvidencePrompt',
  model: 'googleai/gemini-2.5-pro',
  input: { schema: z.object({ companyName: z.string(), websiteContent: z.string() }) },
  output: { format: 'json', schema: DigitalEvidenceSchema },
  prompt: `Analiza la web para encontrar evidencias digitales (stack de e-commerce, idiomas, páginas de envío, etc.).
Empresa: {{companyName}}
Contenido Web (primeras 25000 palabras):
"""
{{websiteContent}}
"""
Rellena TODOS los campos del esquema JSON para 'evidencias'.`,
});

const operationalStatusPrompt = ai.definePrompt({
  name: 'operationalStatusPrompt',
  model: 'googleai/gemini-2.5-pro',
  input: { schema: z.object({ companyName: z.string(), websiteContent: z.string() }) },
  output: { format: 'json', schema: OperationalStatusSchema },
  prompt: `Analiza la web para determinar el estado operativo actual de la empresa (si la web está activa, señales recientes, etc.).
Empresa: {{companyName}}
Contenido Web (primeras 25000 palabras):
"""
{{websiteContent}}
"""
Rellena TODOS los campos del esquema JSON para 'estadoOperativo'.`,
});

const contactIntelligencePrompt = ai.definePrompt({
  name: 'contactIntelligencePrompt',
  model: 'googleai/gemini-2.5-pro',
  input: { schema: z.object({ companyName: z.string(), websiteContent: z.string() }) },
  output: { format: 'json', schema: ContactIntelligenceSchema },
  prompt: `Eres un comercial de Hive50, una empresa de logística y paquetería. Tu objetivo es analizar el contenido de la web de una empresa para preparar la primera llamada.

Empresa: {{companyName}}
Contenido Web (primeras 25000 palabras):
"""
{{websiteContent}}
"""

Tu tarea es:
1.  **Analizar el contenido de la web que te he proporcionado.** Busca nombres de personas, sus cargos (CEO, Director de Operaciones, Jefe de Logística, etc.) y cualquier información de contacto relevante que aparezca en el texto.
2.  **Rellenar TODOS los campos de 'contactabilidad'.** Si encuentras un email, pon 'email_publico' a 'true'. Si encuentras un teléfono, pon 'telefono_publico' a 'true'.
3.  **Rellenar TODOS los campos de 'callPrep' basado en tu análisis:**
    *   Usa la información del texto para inferir el 'contacto_sugerido' (puesto ideal, ej: "Director de Logística" o el nombre de una persona si lo encuentras).
    *   Extrae todos los **emails** que encuentres en el texto. Para cada uno, indica como 'source' la página donde lo encontraste (si lo sabes) o 'Web' en general.
    *   Extrae todos los **teléfonos** que encuentres. Para cada uno, indica como 'source' la página donde lo encontraste o 'Web' en general.
    *   **Como tarea secundaria**, intenta encontrar las URLs de los perfiles de LinkedIn de la empresa y de los directivos. Si no encuentras una URL **válida y completa**, deja el campo vacío. **NO INVENTES URLs**.
    *   Crea un 'guion' de llamada corto. Debe presentarte como de Hive50 y mencionar cómo podéis ayudarles con su logística, personalizándolo a las señales que veas en su web (ej: si exportan, menciona los envíos internacionales).`,
});

const financialAnalysisPrompt = ai.definePrompt({
  name: 'financialAnalysisPrompt',
  model: 'googleai/gemini-2.5-pro',
  input: { schema: z.object({ companyName: z.string(), businessProfileJson: z.string(), operationsAnalysisJson: z.string() }) },
  output: { format: 'json', schema: FinancialAnalysisSchema },
  prompt: `Eres un analista financiero. Basado en el nombre de la empresa y su perfil de negocio y operaciones, infiere sus métricas financieras.
No tienes acceso a datos privados, así que estima basándote en el tamaño percibido, sector y escala operativa del lead.

Empresa: {{companyName}}
Perfil de Negocio:
{{{businessProfileJson}}}
Análisis de Operaciones:
{{{operationsAnalysisJson}}}

Rellena TODOS los campos del esquema JSON para las métricas financieras. Sé realista en tus estimaciones.`,
});

const sourcesAnalysisPrompt = ai.definePrompt({
    name: 'sourcesAnalysisPrompt',
    model: 'googleai/gemini-2.5-pro',
    input: { schema: z.object({ companyName: z.string(), websiteUrl: z.string() }) },
    output: { format: 'json', schema: SourcesAnalysisSchema },
    prompt: `Eres un asistente de investigación. Tu tarea es encontrar fuentes online clave para una empresa.
  Dado el nombre de la empresa y su web, encuentra URLs para:
  - Perfil oficial de LinkedIn
  - Página "Sobre Nosotros" o "Quiénes Somos"
  - Página de "Contacto"
  - Un artículo de noticias o nota de prensa reciente sobre la empresa
  
  Empresa: {{companyName}}
  Web: {{websiteUrl}}
  
  Devuelve una lista de las fuentes encontradas como un objeto JSON con la clave 'fuentes'. Solo devuelve URLs que estés seguro que pertenecen a la empresa. No inventes URLs. Si no encuentras una fuente específica, no la incluyas.`,
});

const riskAndScorePrompt = ai.definePrompt({
  name: 'riskAndScorePrompt',
  model: 'googleai/gemini-2.5-pro',
  input: { schema: z.object({ companyName: z.string(), fullAnalysisJson: z.string() }) },
  output: { format: 'json', schema: RiskAndScoreSchema },
  prompt: `Eres un experto en calificación de leads y evaluación de riesgos.
Con el análisis completo de una empresa, tu tarea es realizar el análisis de riesgo final y calcular el score definitivo.

Empresa: {{companyName}}
Análisis Completo:
{{{fullAnalysisJson}}}

Realiza estas tareas:
1. Rellena TODOS los campos del esquema JSON para 'metricasRiesgo'.
2. Calcula el 'score' final de 0 a 100, ponderando todos los datos disponibles.
3. Crea el 'scoreBreakdown' que justifique el score.
4. Escribe la 'decision.razon' final.
No te preocupes por las fuentes, ya han sido recopiladas.`,
});

const enrichLeadFlow = ai.defineFlow(
  {
    name: 'enrichLeadFlow',
    inputSchema: EnrichLeadInputSchema,
    outputSchema: z.void(),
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
        await updateDoc(leadRef, {
            enrichmentStatus: 'running',
            enrichmentProgress: 0,
            enrichmentLog: [],
        });
        await logEvent("Preparación", "Iniciando proceso de investigación por fases.", 5);

        const leadSnap = await getDoc(leadRef);
        if (!leadSnap.exists()) throw new Error(`Lead with ID ${leadId} not found.`);
        const lead = leadSnap.data() as Lead;
        if (!lead.web) throw new Error(`Lead ${leadId} no tiene una web para analizar.`);

        const websiteContent = await getCompanyWebsiteContentTool({ url: lead.web });
        if (websiteContent.textContent.length < 150 || websiteContent.textContent.startsWith('Error:')) {
            throw new Error(`No se pudo obtener contenido válido de ${lead.web}.`);
        }
        const content = websiteContent.textContent.substring(0, 25000);

        // --- FASE 1: Business Profile ---
        await logEvent("Fase 1: Perfil de Negocio", "La IA está analizando el modelo de negocio.", 15);
        const businessProfileResult = await businessProfilePrompt({ companyName: lead.empresa, websiteContent: content });
        if (!businessProfileResult.output) throw new Error("Fase 1 (Perfil de Negocio) fallida: La IA no devolvió una estructura válida.");
        const businessProfile = BusinessProfileSchema.parse(businessProfileResult.output);
        await updateDoc(leadRef, businessProfile as any);

        // --- FASE 2: Operations Analysis ---
        await logEvent("Fase 2: Operaciones", "Analizando logística y exclusiones.", 30);
        const operationsResult = await operationsAnalysisPrompt({ companyName: lead.empresa, websiteContent: content });
        if (!operationsResult.output) throw new Error("Fase 2 (Operaciones) fallida: La IA no devolvió una estructura válida.");
        const operationsAnalysis = OperationsAnalysisSchema.parse(operationsResult.output);
        await updateDoc(leadRef, operationsAnalysis as any);

        // --- FASE 3: Digital Evidence ---
        await logEvent("Fase 3: Evidencias Digitales", "Investigando el stack tecnológico y señales web.", 40);
        const digitalEvidenceResult = await digitalEvidencePrompt({ companyName: lead.empresa, websiteContent: content });
        if (!digitalEvidenceResult.output) throw new Error("Fase 3 (Evidencias Digitales) fallida: La IA no devolvió una estructura válida.");
        const digitalEvidence = DigitalEvidenceSchema.parse(digitalEvidenceResult.output);
        await updateDoc(leadRef, digitalEvidence as any);
        
        // --- FASE 4: Operational Status ---
        await logEvent("Fase 4: Estado Operativo", "Verificando actividad reciente de la empresa.", 50);
        const operationalStatusResult = await operationalStatusPrompt({ companyName: lead.empresa, websiteContent: content });
        if (!operationalStatusResult.output) throw new Error("Fase 4 (Estado Operativo) fallida: La IA no devolvió una estructura válida.");
        const operationalStatus = OperationalStatusSchema.parse(operationalStatusResult.output);
        await updateDoc(leadRef, operationalStatus as any);

        // --- FASE 5: Contact Intelligence ---
        await logEvent("Fase 5: Inteligencia de Contacto", "Buscando información de contacto.", 60);
        const contactResult = await contactIntelligencePrompt({ companyName: lead.empresa, websiteContent: content });
        if (!contactResult.output) throw new Error("Fase 5 (Inteligencia de Contacto) fallida: La IA no devolvió una estructura válida.");
        const contactIntelligence = ContactIntelligenceSchema.parse(contactResult.output);
        await updateDoc(leadRef, contactIntelligence as any);
        
        // --- FASE 6: Financial Analysis ---
        await logEvent("Fase 6: Análisis Financiero", "Estimando métricas financieras.", 75);
        const financialResult = await financialAnalysisPrompt({
            companyName: lead.empresa,
            businessProfileJson: JSON.stringify(businessProfile),
            operationsAnalysisJson: JSON.stringify(operationsAnalysis),
        });
        if (!financialResult.output) throw new Error("Fase 6 (Análisis Financiero) fallida: La IA no devolvió una estructura válida.");
        const financialAnalysis = FinancialAnalysisSchema.parse(financialResult.output);
        await updateDoc(leadRef, financialAnalysis as any);

        // --- FASE 7: Búsqueda de Fuentes ---
        await logEvent("Fase 7: Búsqueda de Fuentes", "Recopilando y desduplicando fuentes de información.", 85);
        const sourcesResult = await sourcesAnalysisPrompt({ companyName: lead.empresa, websiteUrl: lead.web });
        if (sourcesResult.output) {
            const sourcesAnalysis = SourcesAnalysisSchema.parse(sourcesResult.output);

            const updatedLeadSnap = await getDoc(leadRef);
            const currentLead = updatedLeadSnap.data() as Lead;
            const existingFuentes = currentLead.fuentes || [];
            const newFuentes = sourcesAnalysis.fuentes || [];

            const fuentesByURL = new Map(existingFuentes.map(f => [f.url, f]));
            newFuentes.forEach(f => {
                if (f.url && !fuentesByURL.has(f.url)) {
                    fuentesByURL.set(f.url, f);
                }
            });
            const finalFuentes = Array.from(fuentesByURL.values());
            await updateDoc(leadRef, { fuentes: finalFuentes });
        }
        
        // --- FASE 8: Risk and Final Score ---
        await logEvent("Fase 8: Riesgo y Score", "Calculando el score final.", 95);
        const fullAnalysisSnap = await getDoc(leadRef);
        const fullAnalysis = fullAnalysisSnap.data();

        const riskAndScoreResult = await riskAndScorePrompt({
            companyName: lead.empresa,
            fullAnalysisJson: JSON.stringify(fullAnalysis),
        });
        if (!riskAndScoreResult.output) throw new Error("Fase 8 (Riesgo y Score) fallida: La IA no devolvió una estructura válida.");
        const riskAndScore = RiskAndScoreSchema.parse(riskAndScoreResult.output);

        const finalUpdateData = {
            ...riskAndScore,
            enriquecidoEn: new Date().toISOString(),
            enrichmentStatus: 'done',
            enrichmentProgress: 100,
            enrichmentStep: 'Completado',
        };

        // --- FINALIZACIÓN ---
        await updateDoc(leadRef, finalUpdateData as any);
        await logEvent("Finalizado", "Proceso de enriquecimiento completado con éxito.", 100);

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


export async function runLeadEnrichmentFlow(input: EnrichLeadInput): Promise<void> {
    await enrichLeadFlow(input);
}
