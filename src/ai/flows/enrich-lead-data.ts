
'use server';

/**
 * @fileOverview Defines a Genkit flow for enriching lead data.
 * The flow takes basic company information, uses AI to research and fill out a detailed
 * lead profile, and returns the complete, structured data.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { geocodeAddress, getPageSpeedInsights, getPlaceDetails } from '../../app/dashboard/tools';
import { Output, Attribution } from 'genkit';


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
    metrics: z.any().optional().describe('Raw performance metrics from PageSpeed Insights.'),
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
            metrics: result.data.loadingExperience,
        };
    }
);


const EnrichLeadInputSchema = z.object({
  empresa: z.string().describe('The name of the company.'),
  web: z.string().describe('The company website URL.'),
  sector: z.string().optional().describe('The industry sector, if known.'),
  zona: z.string().optional().describe('The geographical area, if known.'),
});

const CoordenadasSchema = z.object({
  lat: z.number().describe('Latitude'),
  lng: z.number().describe('Longitude'),
});

const DecisionSchema = z.object({
  razon: z.string().describe('A single, compelling sentence explaining why this is a good lead.'),
  confianza: z.enum(['Alta', 'Media', 'Baja']).describe('The AI\'s confidence in its own analysis.'),
});

const ResumenSchema = z.object({
  que_hace: z.string().describe('A brief description of what the company does.'),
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
  enlacesRedesSociales: z.object({}).catchall(z.string().url()).optional().describe('An object containing URLs to social media profiles (e.g., { linkedin: "...", twitter: "..." }).')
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
        existe: z.boolean().describe('Are there registered payment defaults?'),
        importeTotal: z.number().optional().describe('Total amount of defaults, if any.'),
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
  // Identidad
  empresa: z.string(),
  web: z.string(),
  sector: z.string(),
  zona: z.enum(["Corredor del Henares", "Zona Sur", "Madrid Centro", "Madrid Norte", "Otro"]),
  direccion: z.string().describe('The full physical address of the company\'s operational headquarters in Madrid.'),
  coordenadas: CoordenadasSchema,
  cif: z.string().optional(),
  facturacionAnual: z.number().optional(),
  
  // Scoring & Análisis
  score: z.number().min(0).max(100).describe('The Score from 0-100, representing the lead\'s potential.'),
  decision: DecisionSchema,
  resumen: ResumenSchema,
  icpFit: IcpFitSchema,
  
  // Datos detallados
  evidencias: EvidenciasSchema,
  logistica: LogisticaSchema,
  callPrep: CallPrepSchema,
  metricasFinancieras: MetricasFinancierasSchema,
  metricasRiesgo: MetricasRiesgoSchema,
  
  // Inteligencia de Acción
  proximaAccion: ProximaAccionSchema.describe('The suggested next best action for this lead.'),

  // Fuentes
  fuentes: z.array(FuenteSchema).optional().describe('An array of sources for the key data points found.'),
  
  // Campos deprecados
  señales: z.array(z.string()).describe('Provide an empty array for this deprecated field.'),
  analisisIA: z.string().describe('Provide an empty string for this deprecated field.'),
});


export type EnrichLeadOutput = z.infer<typeof EnrichLeadOutputSchema>;

// The main exported function that will be called by the server action.
export async function enrichLeadData(input: z.infer<typeof EnrichLeadInputSchema>): Promise<EnrichLeadOutput> {
  return enrichLeadDataFlow(input);
}

const enrichLeadDataPrompt = ai.definePrompt({
  name: 'enrichLeadDataPrompt',
  input: { schema: EnrichLeadInputSchema },
  output: { schema: EnrichLeadOutputSchema },
  model: 'googleai/gemini-1.5-pro-latest',
  tools: [obtenerDatosFinancieros, analizarUbicacion, detectarStackTecnologico, estimarTraficoWeb, { urlContext: {} }],
  config: {
    googleSearchRetrieval: {},
  },
  prompt: `You are an expert senior business analyst. Your task is to perform a step-by-step investigation of a company and deliver a structured, verifiable report.

  **INPUT:**
  - Company: {{{empresa}}}
  - Website: {{{web}}}
  - Sector (optional): {{{sector}}}
  - Zone (optional): {{{zona}}}

  **INVESTIGATION PROTOCOL (Chain of Thought):**

  **Paso 1: Análisis Preliminar y de Entorno.**
  - Use Google Search and the 'urlContext' tool on the company's website ({{{web}}}) to understand their business model, products, and online presence. Find the full, physical OPERATIONAL headquarters address in the Community of Madrid. This is critical.
  - Use the 'detectarStackTecnologico' tool to identify the e-commerce platform. This is a key signal for volume.
  - Use the 'estimarTraficoWeb' tool to check if the site has significant real-world traffic, another key volume indicator.

  **Paso 2: Análisis Geoespacial.**
  - Once you have the address, use the 'analizarUbicacion' tool to understand its context.
  - Is it in an industrial park? An office building? A residential area? Note this in your analysis. This step is vital to validate if they can have logistical operations.
  
  **Paso 3: Análisis Financiero.**
  - Use the 'obtenerDatosFinancieros' tool to fetch structured financial data. This is PREFERRED over general web searches for financial metrics.
  - If the tool fails, you may use Google Search as a fallback, but you MUST cite the URL of the source.
  
  **Paso 4: Síntesis y Relleno de Datos.**
  - With all the information gathered, fill out EVERY field in the output JSON schema.
  - **CRITICAL RULE:** For any financial or risk metric, if you cannot find a verifiable source (from a tool or a specific URL), you MUST return 'null' for that field. DO NOT invent or estimate data without a source.
  - 'score': Base this 0-100 score on all findings. High score means high probability of meeting all ICP criteria.
  - 'icpFit': Use 'true', 'false', or 'unknown' based on evidence.
  - 'fuentes': Populate this array with sources from your search and tool use. This is mandatory for verifiability.
  - 'guion': Create a powerful, personalized opening line for a cold call that references a SPECIFIC, verifiable finding from your investigation (e.g., "Hola, veo que usáis Shopify y que tenéis bastante tráfico según el Chrome User Report..." o "Hola, veo que operáis desde el polígono industrial de Getafe...").

  **Paso 5: Sugerir Próxima Acción.**
  - Based on your final analysis and score, define the most logical next step ('proximaAccion').
  - If score > 90 and ICP fit is strong: suggest an immediate call.
  - If score is 75-89 or there's a key unknown: suggest a specific investigation step (e.g., "Verificar el tipo de producto en su catálogo para confirmar si es paquetería").
  - If score < 75 or it's a clear misfit: suggest closing the lead.
  - Set the 'fecha' to a reasonable future date (e.g., tomorrow morning for a call, in 2 days for an investigation). Use ISO 8601 format.

  Provide your complete, SOURCED analysis in the specified JSON format.`,
});

const enrichLeadDataFlow = ai.defineFlow(
  {
    name: 'enrichLeadDataFlow',
    inputSchema: EnrichLeadInputSchema,
    outputSchema: EnrichLeadOutputSchema,
  },
  async (input) => {
    const response = await enrichLeadDataPrompt.generate({ input });
    const output = response.output();

    if (!output) {
      throw new Error('AI analysis failed to produce an output.');
    }

    // Process attribution to populate 'fuentes'
    const citations = response.attribution()?.citations;
    if (citations && citations.length > 0) {
      output.fuentes = citations.map((citation) => ({
        dato: citation.context?.title || new URL(citation.uri).hostname,
        url: citation.uri,
        nombre: new URL(citation.uri).hostname.replace('www.', ''),
      }));
    }

    return output;
  }
);
