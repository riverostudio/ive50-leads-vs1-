
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { getCompanyWebsiteContentTool } from '../tools/prospecting-tools';
import { initializeServerApp } from '@/firebase/server-init';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { type Lead, LeadEnrichmentSchema, EnrichLeadInputSchema, type EnrichLeadInput, type Fuente, type Coordenadas } from '@/lib/types';


async function geocodeLeadAddress(address: string): Promise<Coordenadas | null> {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) return null;
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}&region=ES`;
    try {
        const response = await fetch(url);
        const data = await response.json();
        if (data.status === 'OK' && data.results.length > 0) {
            const location = data.results[0].geometry.location;
            return { lat: location.lat, lng: location.lng };
        }
        return null;
    } catch (error) {
        console.error('Geocoding error in flow:', error);
        return null;
    }
}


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

const evidenciasShape = LeadEnrichmentSchema.shape.evidencias.unwrap().shape;

// Schemas for Fase 4 sub-steps
const DigitalEvidenceTechSchema = LeadEnrichmentSchema.pick({
    evidencias: true
}).deepPartial().extend({
    evidencias: z.object({
        stack_ecommerce: evidenciasShape.stack_ecommerce.optional(),
        idiomas: evidenciasShape.idiomas.optional(),
    }).optional()
});

const DigitalEvidenceLogisticsPoliciesSchema = LeadEnrichmentSchema.pick({
    evidencias: true
}).deepPartial().extend({
    evidencias: z.object({
        shipping_page: evidenciasShape.shipping_page.optional(),
        returns_page: evidenciasShape.returns_page.optional(),
        tracking: evidenciasShape.tracking.optional(),
    }).optional()
});

const DigitalEvidenceOperationsSchema = LeadEnrichmentSchema.pick({
    evidencias: true
}).deepPartial().extend({
     evidencias: z.object({
        señales_almacen: evidenciasShape.señales_almacen.optional(),
        partner_3pl: evidenciasShape.partner_3pl.optional(),
        mencion_envios_diarios: evidenciasShape.mencion_envios_diarios.optional(),
        ops_team_size_tier: evidenciasShape.ops_team_size_tier.optional(),
        alta_frecuencia_devoluciones: evidenciasShape.alta_frecuencia_devoluciones.optional(),
     }).optional()
});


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

// Prompts for Fase 4 sub-steps
const digitalEvidenceTechPrompt = ai.definePrompt({
    name: 'digitalEvidenceTechPrompt',
    model: 'googleai/gemini-2.5-pro',
    input: { schema: z.object({ companyName: z.string(), websiteContent: z.string() }) },
    output: { format: 'json', schema: DigitalEvidenceTechSchema },
    prompt: `Analiza la web para identificar la tecnología y los idiomas.
  Empresa: {{companyName}}
  Contenido Web (primeras 25000 palabras):
  """
  {{websiteContent}}
  """
  
  Tu tarea es rellenar los siguientes campos del esquema JSON para 'evidencias': 'stack_ecommerce', 'idiomas'.
  **REGLA CRÍTICA:** Cada campo DEBE ser un objeto con una clave "value".
  
  EJEMPLO CORRECTO:
  "evidencias": {
    "stack_ecommerce": { "value": "Shopify" },
    "idiomas": { "value": ["Español", "Inglés"] }
  }
  
  EJEMPLO INCORRECTO:
  "evidencias": {
    "stack_ecommerce": "Shopify"
  }`,
});
  
const digitalEvidenceLogisticsPoliciesPrompt = ai.definePrompt({
    name: 'digitalEvidenceLogisticsPoliciesPrompt',
    model: 'googleai/gemini-2.5-pro',
    input: { schema: z.object({ companyName: z.string(), websiteContent: z.string() }) },
    output: { format: 'json', schema: DigitalEvidenceLogisticsPoliciesSchema },
    prompt: `Analiza la web para encontrar políticas de logística.
  Empresa: {{companyName}}
  Contenido Web (primeras 25000 palabras):
  """
  {{websiteContent}}
  """
  
  Tu tarea es rellenar los siguientes campos del esquema JSON para 'evidencias': 'shipping_page', 'returns_page', 'tracking'.
  **REGLA CRÍTICA:** Cada campo DEBE ser un objeto con una clave "value". El valor de esta clave "value" DEBE ser una de estas tres cadenas de texto exactas: "true", "false", o "unknown".
  
  EJEMPLO CORRECTO:
  "evidencias": {
    "shipping_page": { "value": "true" },
    "returns_page": { "value": "false" },
    "tracking": { "value": "unknown" }
  }
  
  EJEMPLO INCORRECTO:
  "evidencias": {
    "shipping_page": "true"
  }`,
});

const digitalEvidenceOperationsPrompt = ai.definePrompt({
    name: 'digitalEvidenceOperationsPrompt',
    model: 'googleai/gemini-2.5-pro',
    input: { schema: z.object({ companyName: z.string(), websiteContent: z.string() }) },
    output: { format: 'json', schema: DigitalEvidenceOperationsSchema },
    prompt: `Analiza la web para encontrar señales operativas de logística.
  Empresa: {{companyName}}
  Contenido Web (primeras 25000 palabras):
  """
  {{websiteContent}}
  """
  
  Tu tarea es rellenar los siguientes campos del esquema JSON para 'evidencias': 'señales_almacen', 'partner_3pl', 'mencion_envios_diarios', 'ops_team_size_tier', 'alta_frecuencia_devoluciones'.
  **REGLA CRÍTICA:** Cada campo DEBE ser un objeto con una clave "value". Para los campos que son una pregunta de sí/no, el valor de "value" DEBE ser una de estas tres cadenas de texto exactas: "true", "false", o "unknown".
  
  EJEMPLO CORRECTO:
  "evidencias": {
    "señales_almacen": { "value": "true" },
    "ops_team_size_tier": { "value": "1-5" }
  }`,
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

**REGLA CRÍTICA:** Todos los valores numéricos, como la facturación o el EBITDA, deben ser devueltos como números enteros (integer), SIN comas, puntos, símbolos de moneda (€, $) o texto adicional. Por ejemplo, para cinco millones de euros, debes devolver 5000000.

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
1.  **REGLA CRÍTICA:** Todos los valores numéricos (score, impact, rating, etc.) deben ser devueltos como **números enteros (integer)** sin símbolos ni texto.
2. Rellena TODOS los campos del esquema JSON para 'metricasRiesgo'.
3. Calcula el 'score' final de 0 a 100, ponderando todos los datos disponibles.
4. Crea el 'scoreBreakdown' que justifique el score.
5. Escribe la 'decision.razon' final.
No te preocupes por las fuentes, ya han sido recopiladas.`,
});

const enrichLeadFlow = ai.defineFlow(
  {
    name: 'enrichLeadFlow',
    inputSchema: EnrichLeadInputSchema,
    outputSchema: z.object({ error: z.string().optional() }),
  },
  async ({ leadId }) => {
    const { firestore } = initializeServerApp();
    const leadRef = doc(firestore, 'leads', leadId);
    let hasErrors = false;

    const logEvent = async (step: string, summary: string, progress: number, error?: boolean) => {
        if (error) hasErrors = true;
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
        if (!leadSnap.exists()) {
             throw new Error(`Lead con ID ${leadId} no encontrado.`);
        }
        let lead = leadSnap.data() as Lead;

        // --- FASE 1.5: Geocodificación ---
        if (!lead.coordenadas && lead.direccion) {
            await logEvent("Geocodificación", "Buscando coordenadas de la dirección.", 8);
            try {
                const coords = await geocodeLeadAddress(lead.direccion);
                if (coords) {
                    await updateDoc(leadRef, { coordenadas: coords });
                    lead = (await getDoc(leadRef)).data() as Lead;
                } else {
                    throw new Error("No se pudo geocodificar la dirección.");
                }
            } catch (e: any) {
                await logEvent("Geocodificación", `Error: ${e.message}`, 8, true);
                throw e;
            }
        }
        await updateDoc(leadRef, { enrichmentProgress: 10 });


        if (!lead.web) {
            await logEvent("Análisis Web", "Lead no tiene una web para analizar. Saltando fases de análisis web.", 15, true);
        } else {
            let content = '';
            try {
                const websiteContent = await getCompanyWebsiteContentTool({ url: lead.web });
                if (websiteContent.textContent.length < 150 || websiteContent.textContent.startsWith('Error:')) {
                    throw new Error(`No se pudo obtener contenido válido de ${lead.web}.`);
                }
                content = websiteContent.textContent.substring(0, 25000);
            } catch (e: any) {
                await logEvent("Obtención Web", `Error: ${e.message}`, 15, true);
                throw e;
            }

            if (content) {
                let businessProfile: BusinessProfile | null = null;
                let operationsAnalysis: OperationsAnalysis | null = null;
                
                await logEvent("Fase 2: Perfil de Negocio", "Analizando el modelo de negocio.", 20);
                try {
                    const businessProfileResult = await businessProfilePrompt({ companyName: lead.empresa, websiteContent: content });
                    if (!businessProfileResult.output) throw new Error("La IA no devolvió una estructura válida.");
                    businessProfile = BusinessProfileSchema.parse(businessProfileResult.output);
                    await updateDoc(leadRef, businessProfile as any);
                } catch (e: any) {
                    await logEvent("Fase 2: Perfil de Negocio", `Error: ${e.message}`, 20, true);
                    throw e;
                }

                await logEvent("Fase 3: Operaciones", "Analizando logística y exclusiones.", 30);
                try {
                    const operationsResult = await operationsAnalysisPrompt({ companyName: lead.empresa, websiteContent: content });
                    if (!operationsResult.output) throw new Error("La IA no devolvió una estructura válida.");
                    operationsAnalysis = OperationsAnalysisSchema.parse(operationsResult.output);
                    await updateDoc(leadRef, operationsAnalysis as any);
                } catch (e: any) {
                    await logEvent("Fase 3: Operaciones", `Error: ${e.message}`, 30, true);
                    throw e;
                }
                
                // Sub-phases for Digital Evidence
                await logEvent("Fase 4.1: Tecnología Web", "Investigando stack tecnológico e idiomas.", 40);
                try {
                    const result = await digitalEvidenceTechPrompt({ companyName: lead.empresa, websiteContent: content });
                    if (!result.output) throw new Error("La IA no devolvió una estructura válida.");
                    const data = DigitalEvidenceTechSchema.parse(result.output);
                    await updateDoc(leadRef, data as any);
                } catch (e: any) {
                    await logEvent("Fase 4.1: Tecnología Web", `Error: ${e.message}`, 40, true);
                    throw e;
                }
                
                await logEvent("Fase 4.2: Políticas Logísticas", "Buscando políticas de envío y devolución.", 43);
                try {
                    const result = await digitalEvidenceLogisticsPoliciesPrompt({ companyName: lead.empresa, websiteContent: content });
                    if (!result.output) throw new Error("La IA no devolvió una estructura válida.");
                    const data = DigitalEvidenceLogisticsPoliciesSchema.parse(result.output);
                    await updateDoc(leadRef, { 'evidencias.shipping_page': data.evidencias?.shipping_page, 'evidencias.returns_page': data.evidencias?.returns_page, 'evidencias.tracking': data.evidencias?.tracking });
                } catch (e: any) {
                    await logEvent("Fase 4.2: Políticas Logísticas", `Error: ${e.message}`, 43, true);
                    throw e;
                }

                await logEvent("Fase 4.3: Señales Operativas", "Analizando señales de operación y equipo.", 46);
                try {
                    const result = await digitalEvidenceOperationsPrompt({ companyName: lead.empresa, websiteContent: content });
                    if (!result.output) throw new Error("La IA no devolvió una estructura válida.");
                    const data = DigitalEvidenceOperationsSchema.parse(result.output);
                    await updateDoc(leadRef, { 
                        'evidencias.señales_almacen': data.evidencias?.señales_almacen, 
                        'evidencias.partner_3pl': data.evidencias?.partner_3pl,
                        'evidencias.mencion_envios_diarios': data.evidencias?.mencion_envios_diarios,
                        'evidencias.ops_team_size_tier': data.evidencias?.ops_team_size_tier,
                        'evidencias.alta_frecuencia_devoluciones': data.evidencias?.alta_frecuencia_devoluciones
                    });
                } catch (e: any) {
                    await logEvent("Fase 4.3: Señales Operativas", `Error: ${e.message}`, 46, true);
                    throw e;
                }

                await logEvent("Fase 5: Estado Operativo", "Verificando actividad reciente de la empresa.", 50);
                try {
                    const operationalStatusResult = await operationalStatusPrompt({ companyName: lead.empresa, websiteContent: content });
                    if (!operationalStatusResult.output) throw new Error("La IA no devolvió una estructura válida.");
                    const operationalStatus = OperationalStatusSchema.parse(operationalStatusResult.output);
                    await updateDoc(leadRef, operationalStatus as any);
                } catch (e: any) {
                    await logEvent("Fase 5: Estado Operativo", `Error: ${e.message}`, 50, true);
                    throw e;
                }
                
                await logEvent("Fase 6: Inteligencia de Contacto", "Buscando información de contacto.", 60);
                try {
                    const contactResult = await contactIntelligencePrompt({ companyName: lead.empresa, websiteContent: content });
                    if (!contactResult.output) throw new Error("La IA no devolvió una estructura válida.");
                    const contactIntelligence = ContactIntelligenceSchema.parse(contactResult.output);
                    await updateDoc(leadRef, contactIntelligence as any);
                } catch (e: any) {
                    await logEvent("Fase 6: Inteligencia de Contacto", `Error: ${e.message}`, 60, true);
                    throw e;
                }

                await logEvent("Fase 7: Análisis Financiero", "Estimando métricas financieras.", 70);
                try {
                    const financialResult = await financialAnalysisPrompt({
                        companyName: lead.empresa,
                        businessProfileJson: JSON.stringify(businessProfile || {}),
                        operationsAnalysisJson: JSON.stringify(operationsAnalysis || {}),
                    });
                    if (!financialResult.output) throw new Error("La IA no devolvió una estructura válida.");
                    const financialAnalysis = FinancialAnalysisSchema.parse(financialResult.output);
                    await updateDoc(leadRef, financialAnalysis as any);
                } catch (e: any) {
                    await logEvent("Fase 7: Análisis Financiero", `Error: ${e.message}`, 70, true);
                    throw e;
                }
                
                await logEvent("Fase 8: Búsqueda de Fuentes", "Recopilando y desduplicando fuentes.", 80);
                try {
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
                } catch (e: any) {
                    await logEvent("Fase 8: Búsqueda de Fuentes", `Error: ${e.message}`, 80, true);
                    throw e;
                }
            }
        }
        
        await logEvent("Fase 9: Riesgo y Score", "Calculando el score final.", 90);
        try {
            const fullAnalysisSnap = await getDoc(leadRef);
            const fullAnalysis = fullAnalysisSnap.data();

            const riskAndScoreResult = await riskAndScorePrompt({
                companyName: lead.empresa,
                fullAnalysisJson: JSON.stringify(fullAnalysis),
            });
            if (!riskAndScoreResult.output) throw new Error("La IA no devolvió una estructura válida.");
            const riskAndScore = RiskAndScoreSchema.parse(riskAndScoreResult.output);
            
            await updateDoc(leadRef, {
                ...riskAndScore,
                enriquecidoEn: new Date().toISOString(),
            } as any);
        } catch (e: any) {
            await logEvent("Fase 9: Riesgo y Score", `Error: ${e.message}`, 90, true);
            throw e;
        }

        // --- FINALIZACIÓN ---
        const finalStatus = hasErrors ? 'error' : 'done';
        const finalStep = hasErrors ? 'Completado con errores' : 'Completado';
        
        await updateDoc(leadRef, {
            enrichmentStatus: finalStatus,
            enrichmentProgress: 100,
            enrichmentStep: finalStep,
        });
        await logEvent("Finalizado", `Proceso de enriquecimiento finalizado.`, 100, hasErrors);
        return { error: hasErrors ? 'El proceso de enriquecimiento ha finalizado con uno o más errores.' : undefined };

    } catch (e: any) {
        // This will only catch catastrophic errors like the lead not existing or Firestore being down.
        const errorMessage = e instanceof Error ? e.message : 'Error desconocido en el flujo principal.';
        console.error(`[enrichLeadFlow] Catastrophic error processing lead ${leadId}:`, e);

        // Try to update the document with the final error state.
        try {
            const currentSnap = await getDoc(leadRef);
            const currentLog = currentSnap.exists() ? currentSnap.data().enrichmentLog || [] : [];
            await updateDoc(leadRef, {
                enrichmentStatus: 'error',
                enrichmentStep: 'Error catastrófico en el flujo',
                enrichmentLog: [...currentLog, {
                    timestamp: new Date().toISOString(),
                    step: "Error Catastrófico",
                    summary: errorMessage,
                    error: true,
                }],
                enrichmentProgress: 100, // Mark as finished, but with error
            });
        } catch (updateError) {
            // If even updating the doc fails, there's nothing more we can do server-side.
            console.error(`[enrichLeadFlow] Failed to update lead ${leadId} with error state:`, updateError);
        }
        
        return { error: errorMessage };
    }
  }
);


export async function runLeadEnrichmentFlow(input: EnrichLeadInput): Promise<{ error?: string }> {
    try {
        const result = await enrichLeadFlow(input);
        if (result && result.error) {
            return { error: result.error };
        }
        return {};
    } catch (e: any) {
        return { error: e.message || "An unexpected error occurred in the flow." };
    }
}
