
import { z } from 'zod';

export const ETAPAS: Etapa[] = ["Nuevo", "Investigando", "Contactado", "Reunión", "Oportunidad", "Descartado"];
export const ZONAS: ZonaMadrid[] = ["Corredor del Henares", "Zona Sur", "Madrid Centro", "Madrid Norte", "Otro"];

const BoolOrUnknown = z.preprocess((v) => {
  if (v === "true" || v === true) return true;
  if (v === "false" || v === false) return false;
  return "unknown";
}, z.union([z.boolean(), z.literal("unknown")]));

export const FuenteSchema = z.object({
  id: z.string(),
  url: z.string(),
  nombre: z.string(),
  dato: z.string().optional(), // Added for backwards compatibility if needed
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

export const LeadSchema = z.object({
  id: z.string(),
  empresa: z.string(),
  web: z.string().optional(),
  sector: z.string().optional(),
  zona: z.string().optional(),
  direccion: z.string().optional(),
  coordenadas: z.object({
    lat: z.number(),
    lng: z.number(),
  }).optional(),
  cif: z.string().optional(),
  facturacionAnual: z.number().optional(),
  rangoEmpleados: z.string().optional(),
  score: z.number(),
  etapa: z.enum(["Nuevo", "Investigando", "Contactado", "Reunión", "Oportunidad", "Descartado"]),
  enriquecidoEn: z.string().optional(),
  reporteIA: z.string().optional(),
  decision: z.object({
    razon: z.string(),
    confianza: z.enum(['Alta', 'Media', 'Baja']),
  }).optional(),
  resumen: z.object({
    que_hace: z.string(),
    por_que_encaja: z.string(),
    riesgos: z.string(),
  }).optional(),
  icpFit: z.object({
    madrid_operativo: createMetricSchema(BoolOrUnknown).optional(),
    internacional: createMetricSchema(BoolOrUnknown).optional(),
    parcel_fit: createMetricSchema(BoolOrUnknown).optional(),
    volumen_estimado: createMetricSchema(BoolOrUnknown).optional(),
    exclusiones_detectadas: z.boolean().optional(),
    gigante_obvio: z.boolean().optional(),
  }).optional(),
  evidencias: z.object({
    stack_ecommerce: createMetricSchema(z.string()).optional(),
    idiomas: createMetricSchema(z.array(z.string())).optional(),
    shipping_page: createMetricSchema(z.boolean()).optional(),
    returns_page: createMetricSchema(z.boolean()).optional(),
    tracking: createMetricSchema(z.boolean()).optional(),
    señales_almacen: createMetricSchema(z.boolean()).optional(),
    partner_3pl: createMetricSchema(z.boolean()).optional(),
    traficoWebEstimado: createMetricSchema(z.number()).optional(),
    marcasRegistradas: createMetricSchema(z.array(z.string())).optional(),
    enlacesRedesSociales: createMetricSchema(z.array(z.object({ platform: z.string(), url: z.string() }))).optional(),
    mencion_envios_diarios: createMetricSchema(BoolOrUnknown).optional(),
    ops_team_size_tier: createMetricSchema(z.string()).optional(),
    alta_frecuencia_devoluciones: createMetricSchema(BoolOrUnknown).optional(),
  }).optional(),
  logistica: z.object({
    volumen_estimado_tier: createMetricSchema(z.string()).optional(),
    tipo_cliente: createMetricSchema(z.string()).optional(),
    destino_probable: createMetricSchema(z.string()).optional(),
    producto_probable: createMetricSchema(z.string()).optional(),
    red_flags: createMetricSchema(z.string()).optional(),
    paisesImport: createMetricSchema(z.array(z.string())).optional(),
    paisesExport: createMetricSchema(z.array(z.string())).optional(),
    partidasArancelarias: createMetricSchema(z.array(z.string())).optional(),
    flujo_internacional: createMetricSchema(z.enum(["export", "import", "both", "unknown"])).optional(),
    checkout_multi_moneda: createMetricSchema(BoolOrUnknown).optional(),
    checkout_multi_idioma: createMetricSchema(BoolOrUnknown).optional(),
    carriers_detectados: createMetricSchema(z.array(z.string())).optional(),
    tipo_servicio: createMetricSchema(z.enum(["express", "economy", "both", "unknown"])).optional(),
    multi_carrier_detectado: createMetricSchema(BoolOrUnknown).optional(),
    aggregator_plataforma_envios: createMetricSchema(BoolOrUnknown).optional(),
  }).optional(),
  exclusiones: z.object({
      dgr_mercancia_peligrosa: createMetricSchema(BoolOrUnknown).optional(),
      cadena_frio: createMetricSchema(BoolOrUnknown).optional(),
      alimentacion_fresca: createMetricSchema(BoolOrUnknown).optional(),
      carga_industrial_pesada: createMetricSchema(BoolOrUnknown).optional(),
      paletizacion_sistematica: createMetricSchema(BoolOrUnknown).optional(),
      señales_freight: createMetricSchema(BoolOrUnknown).optional(),
  }).optional(),
  pesoVolumetrico: z.object({
      peso_real_max_tier: createMetricSchema(z.string()).optional(),
      parcel_weight_fit: createMetricSchema(BoolOrUnknown).optional(),
      volumetrico_divisor: createMetricSchema(z.number()).optional(),
  }).optional(),
  saturacion: z.object({
      gigante_obvio_saturado: createMetricSchema(BoolOrUnknown).optional(),
      marketplace_puro: createMetricSchema(BoolOrUnknown).optional(),
  }).optional(),
  estadoOperativo: z.object({
      status: createMetricSchema(z.enum(["active", "probably_active", "unclear", "probably_inactive"])).optional(),
      website_alive: createMetricSchema(BoolOrUnknown).optional(),
      señales_recientes: createMetricSchema(BoolOrUnknown).optional(),
      hiring_signals_recientes: createMetricSchema(BoolOrUnknown).optional(),
      conflict_flags: createMetricSchema(z.array(z.string())).optional(),
  }).optional(),
  contactabilidad: z.object({
      canales: z.object({
          telefono_publico: createMetricSchema(BoolOrUnknown).optional(),
          email_publico: createMetricSchema(BoolOrUnknown).optional(),
          formulario_contacto: createMetricSchema(BoolOrUnknown).optional(),
          linkedin: createMetricSchema(BoolOrUnknown).optional(),
      }).optional(),
      call_readiness: createMetricSchema(z.number()).optional(),
  }).optional(),
  callPrep: z.object({
    linkedin_empresa: z.string().optional(),
    contacto_sugerido: z.string().optional(),
    linkedinDirectivos: z.array(z.string()).optional(),
    guion: z.string().optional(),
  }).optional(),
  datosOriginales: z.any().optional(),
  historial: z.array(z.object({
    fecha: z.string(),
    usuario: z.string(),
    nota: z.string(),
  })).optional(),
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
  fuentes: z.array(FuenteSchema).optional(),
  scoreBreakdown: z.array(ScoreBreakdownFactorSchema).optional(),
  proximaAccion: z.object({
    texto: z.string(),
    fecha: z.string(),
  }).optional(),
});

export type Lead = z.infer<typeof LeadSchema>;
export type ScoreBreakdownFactor = z.infer<typeof ScoreBreakdownFactorSchema>;
export type Etapa = "Nuevo" | "Investigando" | "Contactado" | "Reunión" | "Oportunidad" | "Descartado";
export type ZonaMadrid = "Corredor del Henares" | "Zona Sur" | "Madrid Centro" | "Madrid Norte" | "Otro";
export type Coordenadas = { lat: number; lng: number; };
export type SocialLink = { platform: string; url: string; };

export type Metric<T> = {
    value?: T;
    evidenceIds?: string[];
    confidence?: number;
    updatedAt?: string;
};
