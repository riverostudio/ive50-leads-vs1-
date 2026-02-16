
import { z } from 'zod';

export const ETAPAS: Etapa[] = ["Nuevo", "Investigando", "Contactado", "Reunión", "Oportunidad", "Descartado", "Archivado"];
export const ZONAS: ZonaMadrid[] = ["Corredor del Henares", "Zona Sur", "Madrid Centro", "Madrid Norte", "Otro"];

export const BoolOrUnknownString = z.enum(["true", "false", "unknown"]);

export const FuenteSchema = z.object({
  id: z.string(),
  url: z.string(),
  nombre: z.string(),
  dato: z.string().optional(),
  extract: z.string().optional(),
});
export type Fuente = z.infer<typeof FuenteSchema>;

const createMetricSchema = <T extends z.ZodTypeAny>(valueSchema: T) =>
  z.object({
    value: valueSchema.optional(),
    evidenceIds: z.array(z.string()).optional(),
    confidence: z.number().optional(),
    updatedAt: z.string().optional(),
  });

export const ScoreBreakdownFactorSchema = z.object({
    label: z.string(),
    impact: z.number(),
    evidenceIds: z.array(z.string()).optional(),
    tooltip: z.string(),
});

export const PreliminaryAnalysisEvidenceSchema = z.object({
  url: z.string().describe("The source URL for the evidence.").optional(),
  snippet: z.string().describe("The exact quote or text snippet from the source.").optional(),
}).optional();


// Schema for the lightweight, preliminary analysis during prospecting
export const PreliminaryAnalysisSchema = z.object({
  madrid_operativo: BoolOrUnknownString.describe("Is the company operating in Madrid?"),
  parcel_fit: BoolOrUnknownString.describe("Is the product compatible with standard parcel shipping (<25kg)?"),
  exclusiones_detectadas: z.boolean().describe("Are any exclusion criteria detected?"),
  international_shipping_signal: BoolOrUnknownString.describe("Are there clear signs of international shipping?"),
  contactabilidad: z.boolean().describe("Were any email or phone contacts found?"),
  volumen_estimado_tier: z.enum(['bajo', 'medio', 'alto', 'unknown']).describe("Estimated shipping volume tier."),
  tipo_cliente: z.enum(['B2C', 'B2B', 'Mixto', 'unknown']).describe("Main customer type."),
  why_this_lead: z.string().describe("A single concise sentence in Spanish justifying why this is a good lead."),
  evidence: PreliminaryAnalysisEvidenceSchema.optional(),
  gigante_obvio: z.boolean().optional().describe("Is this a giant, well-known company?"),
});
export type PreliminaryAnalysis = z.infer<typeof PreliminaryAnalysisSchema>;

// Schema for a single candidate returned by the prospecting flow
export const ProspectCandidateSchema = z.object({
  id: z.string(), // This is the Google Place ID
  empresa: z.string(),
  web: z.string().url().nullable().optional(),
  preliminaryScore: z.number(),
  status: z.enum(['Cualificado', 'Dudoso', 'Descartado']),
  analysis: PreliminaryAnalysisSchema,
  address: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  mapsUrl: z.string().url().nullable().optional(),
  types: z.array(z.string()).optional(),
  businessStatus: z.string().nullable().optional(),
  rating: z.number().nullable().optional(),
  userRatingCount: z.number().nullable().optional(),
});
export type ProspectCandidate = z.infer<typeof ProspectCandidateSchema>;

// From prospect-flow.ts
export const ProspectInputSchema = z.object({
  query: z.string().describe("La descripción en lenguaje natural del perfil de cliente ideal a buscar."),
  region: z.string().describe("La región geográfica para la búsqueda, ej: 'Madrid', 'Toda España'."),
  excludedIds: z.array(z.string()).optional().describe('Una lista de IDs de Google Places para excluir de los resultados.'),
  previousCandidates: z.array(ProspectCandidateSchema).optional().describe('Resultados de la búsqueda anterior para refinar la nueva búsqueda.')
});
export type ProspectInput = z.infer<typeof ProspectInputSchema>;


// Schema for the output of the entire prospecting flow
export const ProspectOutputSchema = z.object({
  candidates: z.array(ProspectCandidateSchema),
  report: z.object({
    candidateCount: z.number(),
    qualifiedCount: z.number(),
    doubtfulCount: z.number(),
    rejectedCount: z.number(),
    rejectedLeads: z.array(z.object({
      companyName: z.string(),
      websiteUrl: z.string().optional(),
      reason: z.string(),
      details: z.string().optional(),
    })),
  }),
  suggestions: z.object({
    reasoning: z.string(),
    queries: z.array(z.string()),
  }).optional(),
});
export type ProspectOutput = z.infer<typeof ProspectOutputSchema>;

// From cnae-analysis-flow.ts
export const CnaeAnalysisInputSchema = z.object({
  companyName: z.string(),
  companyWebsite: z.string().url().optional(),
});
export type CnaeAnalysisInput = z.infer<typeof CnaeAnalysisInputSchema>;

export const CnaeAnalysisOutputSchema = z.object({
  cnaeCode: z.string().describe("El código CNAE numérico encontrado para la empresa. Ej: '4791'."),
  cnaeDescription: z.string().describe("La descripción oficial completa del código CNAE. Ej: 'Comercio al por menor por correspondencia o Internet'."),
  implications: z.string().describe("Un análisis breve y conciso sobre por qué este CNAE es (o no es) un buen indicador para una empresa de logística y paquetería como Hive50."),
  confidence: z.enum(['Alta', 'Media', 'Baja']).describe("El nivel de confianza en que el CNAE encontrado es el correcto para la empresa."),
});
export type CnaeAnalysisOutput = z.infer<typeof CnaeAnalysisOutputSchema>;


export const LeadEnrichmentSchema = z.object({
  score: z.number().describe("Un score de 0 a 100, donde 100 es un encaje perfecto, recalculado con toda la información."),
  scoreBreakdown: z.array(ScoreBreakdownFactorSchema).optional().describe("Desglose del impacto de cada factor en el score final."),
  decision: z.object({
    razon: z.string().describe("Frase corta y directa que justifica el nuevo score."),
    confianza: z.enum(['Alta', 'Media', 'Baja']).optional(),
  }).describe("Decisión y justificación del score."),
  resumen: z.object({
    que_hace: z.string().describe("Descripción de lo que hace la empresa."),
    por_que_encaja: z.string().describe("Explicación de por qué es un buen lead para una empresa de logística y paquetería."),
    riesgos: z.string().describe("Posibles problemas o riesgos detectados (competencia, producto, logísticos)."),
  }).describe("Resumen ejecutivo del análisis."),
  icpFit: z.object({
    madrid_operativo: createMetricSchema(BoolOrUnknownString).optional(),
    internacional: createMetricSchema(BoolOrUnknownString).optional(),
    parcel_fit: createMetricSchema(BoolOrUnknownString).optional(),
    volumen_estimado: createMetricSchema(BoolOrUnknownString).optional(),
    exclusiones_detectadas: z.boolean().optional(),
    gigante_obvio: z.boolean().optional(),
  }).optional(),
  evidencias: z.object({
    stack_ecommerce: createMetricSchema(z.string()).optional(),
    idiomas: createMetricSchema(z.array(z.string())).optional(),
    shipping_page: createMetricSchema(BoolOrUnknownString).optional(),
    returns_page: createMetricSchema(BoolOrUnknownString).optional(),
    tracking: createMetricSchema(BoolOrUnknownString).optional(),
    señales_almacen: createMetricSchema(BoolOrUnknownString).optional(),
    partner_3pl: createMetricSchema(BoolOrUnknownString).optional(),
    mencion_envios_diarios: createMetricSchema(BoolOrUnknownString).optional(),
    ops_team_size_tier: createMetricSchema(z.string()).optional(),
    alta_frecuencia_devoluciones: createMetricSchema(BoolOrUnknownString).optional(),
  }).optional(),
  logistica: z.object({
    volumen_estimado_tier: createMetricSchema(z.string()).optional(),
    tipo_cliente: createMetricSchema(z.string()).optional(),
    destino_probable: createMetricSchema(z.string()).optional(),
    producto_probable: createMetricSchema(z.string()).optional(),
    red_flags: createMetricSchema(z.string()).optional(),
    flujo_internacional: createMetricSchema(z.enum(["export", "import", "both", "unknown"])).optional(),
    checkout_multi_moneda: createMetricSchema(BoolOrUnknownString).optional(),
    checkout_multi_idioma: createMetricSchema(BoolOrUnknownString).optional(),
    carriers_detectados: createMetricSchema(z.array(z.string())).optional(),
    tipo_servicio: createMetricSchema(z.enum(["express", "economy", "both", "unknown"])).optional(),
    multi_carrier_detectado: createMetricSchema(BoolOrUnknownString).optional(),
    aggregator_plataforma_envios: createMetricSchema(BoolOrUnknownString).optional(),
  }).optional(),
  exclusiones: z.object({
    dgr_mercancia_peligrosa: createMetricSchema(BoolOrUnknownString).optional(),
    cadena_frio: createMetricSchema(BoolOrUnknownString).optional(),
    alimentacion_fresca: createMetricSchema(BoolOrUnknownString).optional(),
    carga_industrial_pesada: createMetricSchema(BoolOrUnknownString).optional(),
    paletizacion_sistematica: createMetricSchema(BoolOrUnknownString).optional(),
    señales_freight: createMetricSchema(BoolOrUnknownString).optional(),
  }).optional(),
  pesoVolumetrico: z.object({
      peso_real_max_tier: createMetricSchema(z.string()).optional(),
      parcel_weight_fit: createMetricSchema(BoolOrUnknownString).optional(),
      volumetrico_divisor: createMetricSchema(z.number()).optional(),
  }).optional(),
  saturacion: z.object({
      gigante_obvio_saturado: createMetricSchema(BoolOrUnknownString).optional(),
      marketplace_puro: createMetricSchema(BoolOrUnknownString).optional(),
  }).optional(),
  estadoOperativo: z.object({
      status: createMetricSchema(z.enum(["active", "probably_active", "unclear", "probably_inactive"])).optional(),
      website_alive: createMetricSchema(BoolOrUnknownString).optional(),
      señales_recientes: createMetricSchema(BoolOrUnknownString).optional(),
      hiring_signals_recientes: createMetricSchema(BoolOrUnknownString).optional(),
      conflict_flags: createMetricSchema(z.array(z.string())).optional(),
  }).optional(),
  contactabilidad: z.object({
      canales: z.object({
          telefono_publico: createMetricSchema(BoolOrUnknownString).optional(),
          email_publico: createMetricSchema(BoolOrUnknownString).optional(),
          formulario_contacto: createMetricSchema(BoolOrUnknownString).optional(),
          linkedin: createMetricSchema(BoolOrUnknownString).optional(),
      }).optional(),
      call_readiness: createMetricSchema(z.number()).optional(),
  }).optional(),
  callPrep: z.object({
      linkedin_empresa: z.string().optional().describe("URL del perfil de LinkedIn de la empresa."),
      contacto_sugerido: z.string().nullable().optional().describe("Nombre y/o puesto del contacto ideal para una primera llamada."),
      linkedinDirectivos: z.array(z.string()).optional().describe("URLs a perfiles de LinkedIn de directivos relevantes."),
      guion: z.string().optional().describe("Una frase o idea para iniciar la conversación en una llamada fría."),
      emails: z.array(z.object({ value: z.string(), source: z.string() })).optional().describe("Lista de emails encontrados."),
      telefonos: z.array(z.object({ value: z.string(), source: z.string() })).optional().describe("Lista de teléfonos encontrados."),
  }).describe("Información para preparar la llamada."),
  metricasFinancieras: z.object({
      facturacionAnual: createMetricSchema(z.number()).optional(),
      ebitda: createMetricSchema(z.number()).optional(),
      resultadoEjercicio: createMetricSchema(z.number()).optional(),
      activoTotal: createMetricSchema(z.number()).optional(),
      patrimonioNeto: createMetricSchema(z.number()).optional(),
      deudaFinanciera: createMetricSchema(z.number()).optional(),
      fondoManiobra: createMetricSchema(z.number()).optional(),
      crecimientoVentas: createMetricSchema(z.number()).optional(),
      crecimientoBeneficios: createMetricSchema(z.number()).optional(),
  }).optional(),
  metricasRiesgo: z.object({
      ratingPredictivo: createMetricSchema(z.number()).optional(),
      limiteCreditoRecomendado: createMetricSchema(z.number()).optional(),
      paydex: createMetricSchema(z.number()).optional(),
      impagosRegistrados: createMetricSchema(z.object({ existe: z.boolean(), importeTotal: z.number() })).optional(),
      reclamacionesAdministrativas: createMetricSchema(z.boolean()).optional(),
  }).optional(),
  fuentes: z.array(FuenteSchema).optional().describe("Lista de fuentes de información utilizadas para el análisis."),
  cnaeAnalysis: CnaeAnalysisOutputSchema.nullable().optional(),
});

export type LeadEnrichment = z.infer<typeof LeadEnrichmentSchema>;

export const LeadSchema = LeadEnrichmentSchema.extend({
  id: z.string(),
  empresa: z.string(),
  web: z.string().nullable().optional(),
  sector: z.string().optional(),
  zona: z.string().optional(),
  direccion: z.string().nullable().optional(),
  coordenadas: z.object({
    lat: z.number(),
    lng: z.number(),
  }).nullable().optional(),
  cif: z.string().optional(),
  facturacionAnual: z.number().optional(),
  rangoEmpleados: z.string().optional(),
  etapa: z.enum(["Nuevo", "Investigando", "Contactado", "Reunión", "Oportunidad", "Descartado", "Archivado"]),
  enriquecidoEn: z.string().optional(),
  
  enrichmentStatus: z.enum(['idle', 'running', 'done', 'error']).optional(),
  enrichmentStep: z.string().optional(),
  enrichmentProgress: z.number().optional(),
  enrichmentLog: z.array(z.object({
    timestamp: z.string(),
    step: z.string(),
    summary: z.string(),
    error: z.boolean().optional(),
  })).optional(),

  datosOriginales: z.any().optional(),
  historial: z.array(z.object({
    fecha: z.string(),
    usuario: z.string(),
    nota: z.string(),
  })).optional(),

  proximaAccion: z.object({
    texto: z.string(),
    fecha: z.string(),
  }).optional(),
});

export type Lead = z.infer<typeof LeadSchema>;
export type ScoreBreakdownFactor = z.infer<typeof ScoreBreakdownFactorSchema>;
export type Etapa = "Nuevo" | "Investigando" | "Contactado" | "Reunión" | "Oportunidad" | "Descartado" | "Archivado";
export type ZonaMadrid = "Corredor del Henares" | "Zona Sur" | "Madrid Centro" | "Madrid Norte" | "Otro";
export type Coordenadas = { lat: number; lng: number; };
export type SocialLink = { platform: string; url: string; };

export type Metric<T> = {
    value?: T;
    evidenceIds?: string[];
    confidence?: number;
    updatedAt?: string;
};

// From find-sources-flow.ts
export const FindSourcesInputSchema = z.object({
  companyName: z.string(),
  companyWebsite: z.string().url().optional(),
});
export type FindSourcesInput = z.infer<typeof FindSourcesInputSchema>;

export const FindSourcesOutputSchema = z.object({
  sources: z.array(z.object({
    name: z.string().describe("The name of the source, e.g., 'LinkedIn Profile', 'About Us Page', 'Contact Page'."),
    url: z.string().url().describe("The direct URL to the source."),
  })),
});
export type FindSourcesOutput = z.infer<typeof FindSourcesOutputSchema>;

// From find-contact-flow.ts
export const FindContactInputSchema = z.object({
  companyName: z.string(),
  companyWebsite: z.string().url().optional(),
});
export type FindContactInput = z.infer<typeof FindContactInputSchema>;

export const FindContactOutputSchema = z.object({
    contacto_sugerido: z.string().optional().describe("El puesto o rol sugerido para contactar (ej: 'Director de Logística')."),
    razon: z.string().optional().describe("Una breve justificación de por qué se sugiere este contacto."),
    emails: z.array(z.object({ value: z.string(), source: z.string() })).optional().describe("Lista de emails encontrados con su fuente."),
    telefonos: z.array(z.object({ value: z.string(), source: z.string() })).optional().describe("Lista de teléfonos encontrados con su fuente."),
});
export type FindContactOutput = z.infer<typeof FindContactOutputSchema>;


// From enrich-lead-flow.ts
export const EnrichLeadInputSchema = z.object({
  leadId: z.string(),
});
export type EnrichLeadInput = z.infer<typeof EnrichLeadInputSchema>;

export const SearchQuerySchema = z.object({
    id: z.string(),
    query: z.string(),
    timestamp: z.string(),
});
export type SearchQuery = z.infer<typeof SearchQuerySchema>;
