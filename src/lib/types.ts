
import { z } from 'zod';

const BoolOrUnknown = z.preprocess((v) => {
  if (v === "true") return true;
  if (v === "false") return false;
  if (v === "") return "unknown";
  return v;
}, z.union([z.boolean(), z.string()]));


export const FuenteSchema = z.object({
  dato: z.string(),
  url: z.string(),
  nombre: z.string(),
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
  }).optional(),
  logistica: z.object({
    volumen_estimado_tier: z.string().optional(),
    tipo_cliente: z.string().optional(),
    destino_probable: z.string().optional(),
    producto_probable: z.string().optional(),
    red_flags: z.string().optional(),
    paisesImport: z.array(z.string()).optional(),
    paisesExport: z.array(z.string()).optional(),
    partidasArancelarias: z.array(z.string()).optional(),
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
});

export type Lead = z.infer<typeof LeadSchema>;
export type Fuente = z.infer<typeof FuenteSchema>;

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
