
import { z } from 'zod';

export type Etapa = "Nuevo" | "Investigando" | "Contactado" | "Reunión" | "Oportunidad" | "Descartado";
export const ZonaMadridEnum = z.enum(["Corredor del Henares", "Zona Sur", "Madrid Centro", "Madrid Norte", "Otro"]);
export type ZonaMadrid = z.infer<typeof ZonaMadridEnum>;

export type Confidence = "Alta" | "Media" | "Baja";
export type Coordenadas = { lat: number; lng: number };

export interface MetricasFinancieras {
  ebitda?: number;
  resultadoEjercicio?: number;
  activoTotal?: number;
  patrimonioNeto?: number;
  deudaFinanciera?: number;
  fondoManiobra?: number;
  crecimientoVentas?: number; // %
  crecimientoBeneficios?: number; // %
}

export interface MetricasRiesgo {
  ratingPredictivo?: number; // 0-100
  limiteCreditoRecomendado?: number;
  paydex?: number; // Días de retraso en pagos
  impagosRegistrados?: {
    existe: boolean;
    importeTotal?: number;
  };
  reclamacionesAdministrativas?: boolean;
}

export interface Fuente {
    dato: string;
    url: string;
    nombre: string;
}

export const SocialLinkSchema = z.object({
  platform: z.enum([
    'linkedin', 'twitter', 'instagram', 'facebook', 'tiktok', 'youtube', 'other'
  ]),
  url: z.string().url(),
});

export const LeadSchema = z.object({
  id: z.string(),
  // Identidad
  empresa: z.string(),
  web: z.string(),
  sector: z.string(),
  zona: ZonaMadridEnum,
  direccion: z.string(),
  coordenadas: z.object({ lat: z.number(), lng: z.number() }),
  fechaConstitucion: z.string().optional(),
  nombreGrupo: z.string().optional(), // Si pertenece a un grupo de empresas

  // Nuevos campos del Excel
  cif: z.string().optional(),
  subIndustria: z.string().optional(),
  facturacionAnual: z.number().optional(),
  rangoEmpleados: z.string().optional(),
  
  // Scoring
  score: z.number(), // 0-100
  etapa: z.enum(["Nuevo", "Investigando", "Contactado", "Reunión", "Oportunidad", "Descartado"]),
  enriquecidoEn: z.string().optional(), // Fecha del último enriquecimiento

  // Nuevos campos detallados
  decision: z.object({
    razon: z.string(),
    confianza: z.enum(["Alta", "Media", "Baja"]),
  }),

  resumen: z.object({
    que_hace: z.string(),
    por_que_encaja: z.string(),
    riesgos: z.string(),
  }),

  icpFit: z.object({
    madrid_operativo: z.union([z.boolean(), z.enum(['unknown'])]) as z.ZodType<boolean | 'unknown'>,
    internacional: z.union([z.boolean(), z.enum(['unknown'])]) as z.ZodType<boolean | 'unknown'>,
    parcel_fit: z.union([z.boolean(), z.enum(['unknown'])]) as z.ZodType<boolean | 'unknown'>,
    volumen_estimado: z.union([z.boolean(), z.enum(['unknown'])]) as z.ZodType<boolean | 'unknown'>,
    exclusiones_detectadas: z.boolean(),
    gigante_obvio: z.boolean(),
  }),

  evidencias: z.object({
    stack_ecommerce: z.enum(['Shopify', 'WooCommerce', 'Magento', 'PrestaShop', 'Web propia (no e-commerce transaccional)', 'No detectado']).optional(),
    idiomas: z.array(z.string()).optional(),
    shipping_page: z.boolean(),
    returns_page: z.boolean(),
    tracking: z.boolean(),
    señales_almacen: z.boolean(),
    partner_3pl: z.boolean(),
    traficoWebEstimado: z.number().optional(),
    marcasRegistradas: z.array(z.string()).optional(),
    enlacesRedesSociales: z.array(SocialLinkSchema).optional(),
  }),

  logistica: z.object({
    volumen_estimado_tier: z.enum(['unknown', '50-100', '100-300', '300+']),
    tipo_cliente: z.enum(['B2C', 'B2B', 'Mixto']),
    destino_probable: z.string(),
    producto_probable: z.string(),
    red_flags: z.string().optional(),
    paisesImport: z.array(z.string()).optional(),
    paisesExport: z.array(z.string()).optional(),
    partidasArancelarias: z.array(z.string()).optional(),
  }),
  
  callPrep: z.object({
    linkedin_empresa: z.string().url().optional(),
    contacto_sugerido: z.string(), // "Director Financiero" o "Juan Pérez - Director Financiero"
    linkedinDirectivos: z.array(z.string().url()).optional(),
    guion: z.string(),
  }),

  datosOriginales: z.object({
    telefono: z.string().optional(),
    codigoPostal: z.string().optional(),
    exportImport: z.string().optional(),
    competidor: z.string().optional(),
    upsCustomer: z.string().optional(),
    enterpriseCategory: z.string().optional(),
  }).optional(),
  
  historial: z.array(z.object({
    fecha: z.string(),
    usuario: z.string(),
    nota: z.string(),
  })).optional(),

  metricasFinancieras: z.object({
    ebitda: z.number().optional(),
    resultadoEjercicio: z.number().optional(),
    activoTotal: z.number().optional(),
    patrimonioNeto: z.number().optional(),
    deudaFinanciera: z.number().optional(),
    fondoManiobra: z.number().optional(),
    crecimientoVentas: z.number().optional(),
    crecimientoBeneficios: z.number().optional(),
  }).optional(),

  metricasRiesgo: z.object({
    ratingPredictivo: z.number().optional(),
    limiteCreditoRecomendado: z.number().optional(),
    paydex: z.number().optional(),
    impagosRegistrados: z.object({
        existe: z.boolean(),
        importeTotal: z.number().optional(),
    }).optional(),
    reclamacionesAdministrativas: z.boolean().optional(),
  }).optional(),

  proximaAccion: z.object({
    texto: z.string(),
    fecha: z.string(),
  }).optional(),

  fuentes: z.array(z.object({
    dato: z.string(),
    url: z.string().url(),
    nombre: z.string(),
  })).optional(),

  // Campos deprecados (se mantienen por retrocompatibilidad pero se eliminarán)
  /** @deprecated */
  señales: z.array(z.string()).optional(),
  /** @deprecated */
  analisisIA: z.string().optional(),
});

export type Lead = z.infer<typeof LeadSchema>;
