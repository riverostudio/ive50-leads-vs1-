'use server';

/**
 * @fileOverview Defines a Genkit flow for enriching lead data by first performing
 * web research and then applying custom business tools for a deep analysis.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { geocodeAddress, getPageSpeedInsights, getPlaceDetails } from '../../app/dashboard/tools';
import { LeadSchema } from '@/lib/types';


// Tool Schemas
const FinancialDataToolInputSchema = z.object({
  companyName: z.string().describe('The name of the company to search for financial data.'),
});

const FinancialDataToolOutputSchema = z.object({
  success: z.boolean(),
  error: z.string().optional(),
  data: z.object({
    revenue: z.number().optional(),
    netIncome: z.number().optional(),
    ebitda: z.number().optional(),
    totalAssets: z.number().optional(),
    debt: z.number().optional(),
    creditLimit: z.number().optional(),
  }).optional(),
});


const LocationAnalysisToolInputSchema = z.object({
  address: z.string().describe("The full address to analyze."),
});

const LocationAnalysisToolOutputSchema = z.object({
  success: z.boolean(),
  error: z.string().optional(),
  analysis: z.object({
    isIndustrial: z.boolean().describe("True if the address is in an industrial park or area."),
    isOffice: z.boolean().describe("True if the address is in a business park or office building."),
    nearbyBusinessTypes: z.array(z.string()).describe("A list of business types found nearby."),
  }).optional(),
});

const TechStackToolInputSchema = z.object({
  url: z.string().url().describe('The website URL to analyze.'),
});

const TechStackToolOutputSchema = z.object({
  platform: z.enum(['Shopify', 'WooCommerce', 'Magento', 'PrestaShop', 'Web propia (no e-commerce transaccional)', 'No detectado']),
});

const TrafficEstimationToolInputSchema = z.object({
    url: z.string().url().describe('The website URL to analyze for traffic estimation.'),
});

const TrafficEstimationToolOutputSchema = z.object({
    hasEnoughData: z.boolean().describe('True if the website has enough real-world data in the Chrome User Experience Report.'),
    rank: z.string().optional().describe('A relative ranking of the site\'s popularity (e.g., "Top 1M", "Top 100k") if available.'),
    metricsJson: z.string().optional().describe('JSON.stringify(...) del raw metrics'),
});


// Tools Definition
const obtenerDatosFinancieros = ai.defineTool(
  {
    name: 'obtenerDatosFinancieros',
    description: 'Fetches structured financial data for a given company from reliable financial sources. Use this to get specific metrics like revenue, net income, or debt.',
    inputSchema: FinancialDataToolInputSchema,
    outputSchema: FinancialDataToolOutputSchema,
  },
  async ({ companyName }) => {
    // In a real scenario, this would call a service like Google Finance,
    // Informa, or other financial data provider.
    // For now, we simulate a successful response for a known example.
    console.log(`TOOL: Fetching financial data for ${companyName}`);
    if (companyName.toLowerCase().includes("zytec")) {
        return {
            success: true,
            data: {
                revenue: 3610678.00,
                netIncome: 150234.00,
                ebitda: 450000.00,
                debt: 200000.00,
                creditLimit: 50000.00,
            }
        };
    }
    return { success: false, error: 'Company not found in financial database.' };
  }
);


const analizarUbicacion = ai.defineTool(
  {
    name: 'analizarUbicacion',
    description: "Analyzes a given physical address to determine its environmental context (e.g., industrial park, office area) using Google Maps data.",
    inputSchema: LocationAnalysisToolInputSchema,
    outputSchema: LocationAnalysisToolOutputSchema,
  },
  async ({ address }) => {
    console.log(`TOOL: Analyzing location for ${address}`);
    try {
        const geocodeResult = await geocodeAddress(address);
        if (geocodeResult.error || !geocodeResult.data) {
            return { success: false, error: geocodeResult.error || 'Failed to geocode address.' };
        }
        
        const placeDetails = await getPlaceDetails(geocodeResult.data);
        if (placeDetails.error || !placeDetails.data) {
            return { success: false, error: placeDetails.error || 'Failed to get place details.' };
        }

        const types = placeDetails.data.types || [];
        const isIndustrial = types.includes('industrial') || address.toLowerCase().includes('poligono');
        const isOffice = types.includes('business_park') || types.includes('office_building');

        return {
            success: true,
            analysis: {
                isIndustrial,
                isOffice,
                nearbyBusinessTypes: types.slice(0, 5), // Return top 5 types
            }
        };

    } catch (error) {
        return { success: false, error: error instanceof Error ? error.message : 'Unknown error in analizarUbicacion' };
    }
  }
);

const detectarStackTecnologico = ai.defineTool({
    name: 'detectarStackTecnologico',
    description: 'Analyzes a website\'s source code to detect the underlying e-commerce platform.',
    inputSchema: TechStackToolInputSchema,
    outputSchema: TechStackToolOutputSchema,
    },
    async ({ url }) => {
        try {
            const response = await fetch(url);
            const html = await response.text();

            if (html.includes('cdn.shopify.com') || html.includes('Shopify.theme')) return { platform: 'Shopify' };
            if (html.includes('/wp-content/plugins/woocommerce/')) return { platform: 'WooCommerce' };
            if (html.includes('Mage.Cookies') || html.includes('/skin/frontend/')) return { platform: 'Magento' };
            if (html.includes('prestashop.js') || html.includes('/themes/prestashop/')) return { platform: 'PrestaShop' };
            
            // Check for transactional body classes or scripts
            if (html.includes('checkout') || html.includes('cart') || html.includes('add-to-cart')) {
                 return { platform: 'Web propia (no e-commerce transaccional)' }; // Might be custom
            }

            return { platform: 'No detectado' };
        } catch (error) {
            console.error(`Error fetching URL for tech stack detection: ${error}`);
            return { platform: 'No detectado' };
        }
    }
);

const estimarTraficoWeb = ai.defineTool({
    name: 'estimarTraficoWeb',
    description: 'Uses Google PageSpeed Insights API to get an estimation of a website\'s traffic popularity from the Chrome User Experience Report (CrUX).',
    inputSchema: TrafficEstimationToolInputSchema,
    outputSchema: TrafficEstimationToolOutputSchema,
    }, async ({ url }) => {
        const result = await getPageSpeedInsights(url);
        if (result.error || !result.data) {
            return { hasEnoughData: false, error: result.error };
        }
        
        const hasCrUXData = !!result.data.loadingExperience?.metrics;
        return {
            hasEnoughData: hasCrUXData,
            metricsJson: JSON.stringify(result.data.loadingExperience ?? null),
        };
    }
);

// Input schema for the main flow
const EnrichLeadInputSchema = LeadSchema;

// Schema for social links (replaces z.record)
const SocialLinkSchema = z.object({
  platform: z.enum([
    'linkedin', 'twitter', 'instagram', 'facebook', 'tiktok', 'youtube', 'other'
  ]),
  url: z.string().url(),
});

// STEP 1: Web Research Prompt
const WebResearchInputSchema = z.object({
  empresa: z.string(),
  web: z.string(),
});

const WebResearchOutputSchema = z.object({
  webSummary: z.string().optional().describe("A summary of the company's business model, products, and online presence based on web research."),
  fullAddress: z.string().optional().describe("The full physical operational headquarters address found in the Community of Madrid."),
  socialLinks: z.array(SocialLinkSchema).optional().describe('An array of social media profiles found.'),
  websiteLanguages: z.array(z.string()).optional().describe('List of languages found on the website.'),
});

const webResearchPrompt = ai.definePrompt({
  name: 'webResearchPrompt',
  input: {schema: WebResearchInputSchema},
  config: {
    googleSearchRetrieval: {},
  },
  prompt: `You are a web research specialist. Your task is to investigate a company using its name and website.
  
  Company: {{{empresa}}}
  Website: {{{web}}}
  
  Use Google Search to find:
  1.  A brief summary of what the company does.
  2.  The company's full, physical operational address in the Community of Madrid. It's crucial this is an operational site, not just a registered office.
  3.  Links to their main social media profiles (LinkedIn, etc.).
  4.  The languages the website is available in.

  IMPORTANT: ALWAYS return all fields. If you cannot find a piece of information, return the field with an empty string or an empty array.

  DEVUELVE ÚNICAMENTE UN JSON VÁLIDO:
- sin markdown
- sin backticks
- sin texto antes o después
Empieza directamente con { y termina con }.`,
});


// STEP 2: Main Enrichment Schemas
const CoordenadasSchema = z.object({
  lat: z.number().describe('Latitude'),
  lng: z.number().describe('Longitude'),
});

const DecisionSchema = z.object({
  razon: z.string().describe('A single, compelling sentence explaining why this is a good lead.'),
  confianza: z.enum(['Alta', 'Media', 'Baja']).describe('The AI\'s confidence in its own analysis.'),
});

const ResumenSchema = z.object({
  que_hace: z.string().describe('A brief description of what the company does, using the web summary provided.'),
  por_que_encaja: z.string().describe('A detailed justification of why the company fits the ideal customer profile.'),
  riesgos: z.string().describe('Potential risks or red flags (e.g., "might ship heavy freight, not parcels"). Include location analysis context here.'),
});

const BoolOrUnknown = z.union([z.boolean(), z.enum(['unknown'])]);

const IcpFitSchema = z.object({
  madrid_operativo: BoolOrUnknown.describe('Does the company have operational headquarters (warehouse, etc.) in Madrid?'),
  internacional: BoolOrUnknown.describe('Does the company ship internationally?'),
  parcel_fit: BoolOrUnknown.describe('Are their products suitable for parcel shipping (<25kg)?'),
  volumen_estimado: BoolOrUnknown.describe('Is the estimated shipping volume over 50 parcels/day?'),
  exclusiones_detectadas: z.boolean().describe('Were any exclusion criteria met (e.g., dangerous goods, cold chain)?'),
  gigante_obvio: z.boolean().describe('Is this an obvious giant like Amazon, Zara, etc.?'),
});

const EvidenciasSchema = z.object({
  stack_ecommerce: z.enum(['Shopify', 'WooCommerce', 'Magento', 'PrestaShop', 'Web propia (no e-commerce transaccional)', 'No detectado']).optional().describe('Detected e-commerce technology.'),
  idiomas: z.array(z.string()).optional().describe('List of languages found on the website.'),
  shipping_page: z.boolean().describe('Was a dedicated "Shipping" page found?'),
  returns_page: z.boolean().describe('Was a dedicated "Returns" page found?'),
  tracking: z.boolean().describe('Does the site offer order tracking?'),
  señales_almacen: z.boolean().describe('Were logistics-related job openings found (e.g., "warehouse manager")?'),
  partner_3pl: z.boolean().describe('Is there evidence of partnership with a 3PL provider?'),
  traficoWebEstimado: z.number().optional().describe('Estimated monthly web traffic. Use data from `estimarTraficoWeb` to inform this.'),
  marcasRegistradas: z.array(z.string()).optional().describe('Any registered trademarks found.'),
  enlacesRedesSociales: z.array(SocialLinkSchema).optional().describe('An array of social media profiles found.')
});

const LogisticaSchema = z.object({
  volumen_estimado_tier: z.enum(['unknown', '50-100', '100-300', '300+']).describe('Estimated daily shipping volume tier.'),
  tipo_cliente: z.enum(['B2C', 'B2B', 'Mixto']).describe('Primary customer type.'),
  destino_probable: z.string().describe('Likely international shipping destinations.'),
  producto_probable: z.string().describe('The type of product they likely ship.'),
  red_flags: z.string().optional().describe('Any logistical red flags.'),
  paisesImport: z.array(z.string()).optional().describe('Countries the company likely imports from.'),
  paisesExport: z.array(z.string()).optional().describe('Countries the company likely exports to.'),
  partidasArancelarias: z.array(z.string()).optional().describe('Relevant tariff codes, if found.'),
});

const CallPrepSchema = z.object({
  linkedin_empresa: z.string().url().optional().describe('URL of the company\'s LinkedIn page.'),
  contacto_sugerido: z.string().describe('Suggested job title to contact (e.g., "Logistics Manager").'),
  linkedinDirectivos: z.array(z.string().url()).optional().describe('Array of LinkedIn profile URLs for key executives.'),
  guion: z.string().describe('A personalized, quick opening script for a sales call.'),
});

const MetricasFinancierasSchema = z.object({
    ebitda: z.number().optional().describe('EBITDA.'),
    resultadoEjercicio: z.number().optional().describe('Net Profit/Loss for the year.'),
    activoTotal: z.number().optional().describe('Total Assets.'),
    patrimonioNeto: z.number().optional().describe('Net Equity.'),
    deudaFinanciera: z.number().optional().describe('Financial Debt.'),
    fondoManiobra: z.number().optional().describe('Working Capital.'),
    crecimientoVentas: z.number().optional().describe('Sales growth percentage.'),
    crecimientoBeneficios: z.number().optional().describe('Profit growth percentage.'),
});

const MetricasRiesgoSchema = z.object({
    ratingPredictivo: z.number().min(0).max(100).optional().describe('Predictive risk rating (0-100).'),
    limiteCreditoRecomendado: z.number().optional().describe('Recommended credit limit.'),
    paydex: z.number().optional().describe('Average payment delay in days.'),
    impagosRegistrados: z.object({
        existe: z.boolean(),
        importeTotal: z.number().optional(),
    }).optional(),
    reclamacionesAdministrativas: z.boolean().optional().describe('Are there administrative claims against the company?'),
});

const ProximaAccionSchema = z.object({
    texto: z.string().describe('A clear, concise next action to take with this lead.'),
    fecha: z.string().datetime().describe('The suggested date and time for the next action in ISO 8601 format.'),
});

const FuenteSchema = z.object({
    dato: z.string().describe('The specific data point being sourced (e.g., "Facturación Anual 2023" or "Rating Predictivo").'),
    url: z.string().url().describe('The direct URL where the information was found.'),
    nombre: z.string().describe('The name of the source (e.g., "Registro Mercantil", "Informe Axesor", "Web de la empresa").')
});

const EnrichLeadOutputSchema = z.object({
  empresa: z.string(),
  web: z.string(),
  sector: z.string(),
  zona: z.enum(["Corredor del Henares", "Zona Sur", "Madrid Centro", "Madrid Norte", "Otro"]),
  direccion: z.string().describe('The full physical address of the company\'s operational headquarters in Madrid.'),
  coordenadas: CoordenadasSchema,
  cif: z.string().optional(),
  facturacionAnual: z.number().optional(),
  score: z.number().min(0).max(100).describe('The Score from 0-100, representing the lead\'s potential.'),
  decision: DecisionSchema,
  resumen: ResumenSchema,
  icpFit: IcpFitSchema,
  evidencias: EvidenciasSchema,
  logistica: LogisticaSchema,
  callPrep: CallPrepSchema,
  metricasFinancieras: MetricasFinancierasSchema,
  metricasRiesgo: MetricasRiesgoSchema,
  proximaAccion: ProximaAccionSchema.describe('The suggested next best action for this lead.'),
  fuentes: z.array(FuenteSchema).optional().describe('An array of sources for the key data points found.'),
  // DEPRECATED: Keep for schema compatibility but instruct AI to leave empty
  señales: z.array(z.string()).optional().describe('DEPRECATED: Provide an empty array for this field.'),
  analisisIA: z.string().optional().describe('DEPRECATED: Provide an empty string for this field.'),
});

export type EnrichLeadOutput = z.infer<typeof EnrichLeadOutputSchema>;

// STEP 2: Tool-based Enrichment Prompt
const ToolEnrichmentInputSchema = EnrichLeadInputSchema.extend({
  webSummary: z.string().describe("Summary of the company from web research."),
  fullAddress: z.string().describe("The address found during web research."),
  socialLinks: z.array(SocialLinkSchema).optional(),
  websiteLanguages: z.array(z.string()).optional(),
});

const toolEnrichmentPrompt = ai.definePrompt({
  name: 'toolEnrichmentPrompt',
  input: { schema: ToolEnrichmentInputSchema },
  tools: [obtenerDatosFinancieros, analizarUbicacion, detectarStackTecnologico, estimarTraficoWeb],
  prompt: `You are an expert senior business analyst. Your task is to intelligently enrich a lead object.

  **LEAD DATA (Current State):**
  \`\`\`json
  {{{json lead}}}
  \`\`\`

  **ADDITIONAL CONTEXT (from initial web research):**
  - Web Summary: {{{webSummary}}}
  - Address from Web: {{{fullAddress}}}
  - Social Links: {{{json socialLinks}}}
  - Website Languages: {{{json websiteLanguages}}}

  **YOUR TASK (Intelligent Enrichment Protocol):**

  **Paso 1: Análisis de Datos Existentes.**
  - Revisa el objeto JSON del lead. IDENTIFICA qué campos clave están vacíos, nulos o con valores por defecto como "Análisis pendiente.".
  - Tu objetivo es rellenar SOLAMENTE la información que falta. NO busques ni sobrescribas datos que ya existen y son válidos.

  **Paso 2: Uso Selectivo de Herramientas.**
  - Basado en la información que falta, usa las herramientas disponibles de forma selectiva.
    - Si 'stack_ecommerce' falta, usa 'detectarStackTecnologico'.
    - Si 'traficoWebEstimado' falta, usa 'estimarTraficoWeb'.
    - Si 'direccion' o 'coordenadas' faltan, usa 'analizarUbicacion'.
    - Si los campos de 'metricasFinancieras' están vacíos, usa 'obtenerDatosFinancieros'.

  **Paso 3: Síntesis y Relleno de Datos.**
  - Con los resultados de las herramientas, rellena TODOS los campos que faltaban en el objeto lead.
  - Si una herramienta no devuelve un dato (ej. 'obtenerDatosFinancieros' no encuentra la empresa), rellena los campos correspondientes con "No encontrada". NO dejes campos vacíos ni inventes datos.
  - El campo 'resumen.que_hace' debe basarse en el 'webSummary' proporcionado.
  - Basa 'score', 'icpFit', 'guion', etc., en TODA la información disponible (datos originales del lead + contexto web + resultados de herramientas).

  **Paso 4: Sugerir Próxima Acción.**
  - Basado en tu análisis final, define la 'proximaAccion' (next logical step).

  **OUTPUT FORMAT:**
  DEVUELVE ÚNICAMENTE UN JSON VÁLIDO que represente el objeto Lead COMPLETO y actualizado.
  - No incluyas markdown, backticks, ni texto antes o después del JSON.
  - Empieza directamente con { y termina con }.`,
});

// The main exported function that will be called by the server action.
export async function enrichLeadData(input: z.infer<typeof EnrichLeadInputSchema>): Promise<EnrichLeadOutput> {
  return enrichLeadDataFlow(input);
}

function extractJson(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();

  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error(`No se encontró un JSON en la respuesta del modelo. Respuesta: ${cleaned.slice(0, 400)}`);
  }
  return cleaned.slice(start, end + 1);
}


// STEP 3: Orchestrator Flow
const enrichLeadDataFlow = ai.defineFlow(
  {
    name: 'enrichLeadDataFlow',
    inputSchema: EnrichLeadInputSchema,
    outputSchema: EnrichLeadOutputSchema,
  },
  async (lead) => {
    // 1. Perform web research first
    const webRes = await webResearchPrompt({
      empresa: lead.empresa,
      web: lead.web,
    });
    
    const webRaw = webRes.text;
    if (!webRaw) {
        throw new Error('Web research step failed (no text/output).');
    }
    const webResearchOutput = WebResearchOutputSchema.parse(JSON.parse(extractJson(webRaw)));


    // 2. Use web research output to feed the tool-based enrichment prompt
    const res = await toolEnrichmentPrompt({
      lead: lead, // Pass the whole lead object
      webSummary: webResearchOutput.webSummary || '',
      fullAddress: webResearchOutput.fullAddress || '',
      socialLinks: webResearchOutput.socialLinks,
      websiteLanguages: webResearchOutput.websiteLanguages,
    });
    
    const raw = res.text;
    if (!raw) throw new Error('Tool enrichment step failed (no text/output).');

    const parsed = EnrichLeadOutputSchema.parse(JSON.parse(extractJson(raw)));
    
    let toolEnrichmentOutput = parsed;


    // Process attribution to populate 'fuentes' from Google Search
    const webCitations = webRes.attribution?.citations;
    if (webCitations && webCitations.length > 0) {
      const searchFuentes = webCitations.map((citation) => ({
        dato: citation.context?.title || new URL(citation.uri).hostname,
        url: citation.uri,
        nombre: new URL(citation.uri).hostname.replace('www.', ''),
      }));
      toolEnrichmentOutput.fuentes = [...(toolEnrichmentOutput.fuentes || []), ...searchFuentes];
    }
    
    // Pass through some data from web research directly
    toolEnrichmentOutput.resumen.que_hace = webResearchOutput.webSummary || '';
    if (webResearchOutput.socialLinks) {
       toolEnrichmentOutput.evidencias.enlacesRedesSociales = webResearchOutput.socialLinks;
    }
    if(webResearchOutput.websiteLanguages) {
        toolEnrichmentOutput.evidencias.idiomas = webResearchOutput.websiteLanguages;
    }

    return toolEnrichmentOutput;
  }
);
