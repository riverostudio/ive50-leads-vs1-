
import { z } from 'zod';

const BoolOrUnknown = z.preprocess((v) => {
  if (v === "true" || v === true) return true;
  if (v === "false" || v === false) return false;
  return "unknown";
}, z.union([z.boolean(), z.literal("unknown")]));


export const FuenteSchema = z.object({
  dato: z.string(),
  url: z.string(),
  nombre: z.string(),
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
  web: z.string(),
  sector: z.string(),
  zona: z.string(),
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
    madrid_operativo: BoolOrUnknown.optional(),
    internacional: BoolOrUnknown.optional(),
    parcel_fit: BoolOrUnknown.optional(),
    volumen_estimado: BoolOrUnknown.optional(),
    exclusiones_detectadas: z.boolean().optional(),
    gigante_obvio: z.boolean().optional(),
  }).optional(),
  evidencias: z.object({
    stack_ecommerce: z.string().optional(),
    idiomas: z.array(z.string()).optional(),
    shipping_page: z.boolean().optional(),
    returns_page: z.boolean().optional(),
    tracking: z.boolean().optional(),
    señales_almacen: z.boolean().optional(),
    partner_3pl: z.boolean().optional(),
    traficoWebEstimado: z.number().optional(),
    marcasRegistradas: z.array(z.string()).optional(),
    enlacesRedesSociales: z.array(z.object({ platform: z.string(), url: z.string() })).optional(),
    mencion_envios_diarios: BoolOrUnknown.optional(),
    ops_team_size_tier: z.string().optional(), // <5, 5-10, 10-20, 20+
    alta_frecuencia_devoluciones: BoolOrUnknown.optional(),
  }).optional(),
  logistica: z.object({
    volumen_estimado_tier: z.string().optional(),
    tipo_cliente: z.string().optional(), // B2C, B2B, Mixto
    destino_probable: z.string().optional(),
    producto_probable: z.string().optional(),
    red_flags: z.string().optional(),
    paisesImport: z.array(z.string()).optional(),
    paisesExport: z.array(z.string()).optional(),
    partidasArancelarias: z.array(z.string()).optional(),
    flujo_internacional: z.enum(["export", "import", "both", "unknown"]).optional(),
    checkout_multi_moneda: BoolOrUnknown.optional(),
    checkout_multi_idioma: BoolOrUnknown.optional(),
    carriers_detectados: z.array(z.string()).optional(),
    tipo_servicio: z.enum(["express", "economy", "both", "unknown"]).optional(),
    multi_carrier_detectado: BoolOrUnknown.optional(),
    aggregator_plataforma_envios: BoolOrUnknown.optional(),
  }).optional(),
  exclusiones: z.object({
      dgr_mercancia_peligrosa: BoolOrUnknown.optional(),
      cadena_frio: BoolOrUnknown.optional(),
      alimentacion_fresca: BoolOrUnknown.optional(),
      carga_industrial_pesada: BoolOrUnknown.optional(),
      paletizacion_sistematica: BoolOrUnknown.optional(),
      señales_freight: BoolOrUnknown.optional(),
  }).optional(),
  pesoVolumetrico: z.object({
      peso_real_max_tier: z.string().optional(), // <5, 5-10, 10-25, >25
      parcel_weight_fit: BoolOrUnknown.optional(),
      volumetrico_divisor: z.number().optional(),
  }).optional(),
  saturacion: z.object({
      gigante_obvio_saturado: BoolOrUnknown.optional(),
      marketplace_puro: BoolOrUnknown.optional(),
  }).optional(),
  estadoOperativo: z.object({
      status: z.enum(["active", "probably_active", "unclear", "probably_inactive"]).optional(),
      website_alive: BoolOrUnknown.optional(),
      señales_recientes: BoolOrUnknown.optional(),
      hiring_signals_recientes: BoolOrUnknown.optional(),
      conflict_flags: z.array(z.string()).optional(),
  }).optional(),
  contactabilidad: z.object({
      canales: z.object({
          telefono_publico: BoolOrUnknown.optional(),
          email_publico: BoolOrUnknown.optional(),
          formulario_contacto: BoolOrUnknown.optional(),
          linkedin: BoolOrUnknown.optional(),
      }).optional(),
      call_readiness: z.number().optional(), // 0-100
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
  metricasFinancieras: z.any().optional(),
  metricasRiesgo: z.any().optional(),
  señales: z.array(z.string()).optional(),
  analisisIA: z.string().optional(),
  proximaAccion: z.object({
    texto: z.string(),
    fecha: z.string(),
  }).optional(),
  fuentes: z.array(FuenteSchema).optional(),
  scoreBreakdown: z.array(ScoreBreakdownFactorSchema).optional(),
});

export type Lead = z.infer<typeof LeadSchema>;
export type Fuente = z.infer<typeof FuenteSchema>;
export type ScoreBreakdownFactor = z.infer<typeof ScoreBreakdownFactorSchema>;

export type Etapa = "Nuevo" | "Investigando" | "Contactado" | "Reunión" | "Oportunidad" | "Descartado";
export type ZonaMadrid = "Corredor del Henares" | "Zona Sur" | "Madrid Centro" | "Madrid Norte" | "Otro";

export type Coordenadas = {
  lat: number;
  lng: number;
};

export type SocialLink = {
  platform: string;
  url: string;
};
