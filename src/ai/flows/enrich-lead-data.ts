
'use server';

/**
 * @fileOverview Defines a Genkit flow for enriching lead data.
 * The flow takes basic company information, uses AI to research and fill out a detailed
 * lead profile, and returns the complete, structured data.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { Output, Attribution } from 'genkit';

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
  riesgos: z.string().describe('Potential risks or red flags (e.g., "might ship heavy freight, not parcels").'),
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
  traficoWebEstimado: z.number().optional().describe('Estimated monthly web traffic.'),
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
  tools: [{ urlContext: {} }],
  config: {
    googleSearchRetrieval: {},
  },
  prompt: `You are an expert senior business analyst, not just a data scraper. Your primary goal is accuracy and verifiability for a B2B logistics company in Madrid.
  Your task is to take basic company information, conduct a thorough investigation, and enrich it with detailed, structured, and SOURCED data.

  **INPUT:**
  - Company: {{{empresa}}}
  - Website: {{{web}}}
  - Sector (optional): {{{sector}}}
  - Zone (optional): {{{zona}}}

  **CORE PRINCIPLES:**
  1.  **ACCURACY FIRST:** If a data point cannot be verified from a reliable source (official company filings, reputable business directories like Informa/Axesor, the company's official site), you MUST state it is an estimation or not found. Do not invent data. For any metric (financial, risk), if you cannot find it, return null for that field, do not invent a number.
  2.  **SOURCE EVERYTHING:** For every key financial, risk, or logistical data point you find, you MUST provide the source in the 'fuentes' array. Use your search tool and urlContext tool extensively. This includes Annual Revenue, Credit Ratings, etc.
  3.  **PRIORITIZE SOURCES:** Prefer primary sources (company website, official registries) and high-reputation financial data providers. Secondary sources like news articles can be used for context but should be noted as such.

  **CRITICAL REQUIREMENTS (Your primary filter):**
  1.  **Location (Strict):** Find the physical OPERATIONAL headquarters in the Community of Madrid. A commercial office is not enough. Provide the full address.
  2.  **Logistic Activity:** Core business must involve moving physical goods (B2B or B2C).
  3.  **Minimum Volume (Critical Inference):** Must ship >50 packages/day. Detect signals that strongly correlate with this volume.
  4.  **International:** Must ship outside of Spain.
  5.  **Exclusions:** Exclude dangerous goods, cold chain, fresh food, heavy industrial cargo, and obvious giants (Amazon, Zara, etc.).

  **TASK:**
  Thoroughly research the company using your search and URL analysis tools. Populate ALL fields in the JSON output schema.
  - 'score': A 0-100 probability that the lead meets ALL critical requirements.
  - 'coordenadas': Geocode the physical address.
  - 'icpFit': Use 'true', 'false', or 'unknown'.
  - 'fuentes': For each key metric, provide the source. You MUST populate this field with the real sources you consult.
  - 'guion': A concise, powerful opening line for a cold call that references a specific finding from your research.

  Provide your complete, SOURCED analysis in the specified JSON format.`,
});

const enrichLeadDataFlow = ai.defineFlow(
  {
    name: 'enrichLeadDataFlow',
    inputSchema: EnrichLeadInputSchema,
    outputSchema: EnrichLeadOutputSchema,
  },
  async (input) => {
    const response = await enrichLeadDataPrompt(input);
    const output = response.output();

    if (!output) {
      throw new Error('AI analysis failed to produce an output.');
    }

    // Process attribution to populate 'fuentes'
    const citations: Attribution = response.attribution();
    if (citations?.citations && citations.citations.length > 0) {
      output.fuentes = citations.citations.map((citation) => ({
        dato: citation.context?.title || 'Fuente General',
        url: citation.uri,
        nombre: citation.context?.title || new URL(citation.uri).hostname,
      }));
    }

    return output;
  }
);

    