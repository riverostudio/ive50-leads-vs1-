

export type Etapa = "Nuevo" | "Investigando" | "Contactado" | "Reunión" | "Oportunidad" | "Descartado";
export type ZonaMadrid = "Corredor del Henares" | "Zona Sur" | "Madrid Centro" | "Madrid Norte" | "Otro";
export type Confidence = "Alta" | "Media" | "Baja";
export type Coordenadas = { lat: number; lng: number };


export interface Lead {
  id: string;
  // Identidad
  empresa: string;
  web: string;
  sector: string;
  zona: ZonaMadrid;
  direccion: string;
  coordenadas: Coordenadas;
  // Nuevos campos del Excel
  cif?: string;
  subIndustria?: string;
  facturacionAnual?: number;
  rangoEmpleados?: string;
  
  // Scoring
  score: number; // 0-100
  etapa: Etapa;

  // Nuevos campos detallados
  decision: {
    razon: string;
    confianza: Confidence;
  };

  resumen: {
    que_hace: string;
    por_que_encaja: string;
    riesgos: string;
  };

  icpFit: {
    madrid_operativo: boolean | 'unknown';
    internacional: boolean | 'unknown';
    parcel_fit: boolean | 'unknown';
    volumen_estimado: boolean | 'unknown';
    exclusiones_detectadas: boolean;
    gigante_obvio: boolean;
  };

  evidencias: {
    stack_ecommerce?: 'Shopify' | 'WooCommerce' | 'Magento' | 'PrestaShop' | 'Web propia (no e-commerce transaccional)' | 'No detectado';
    idiomas?: string[];
    shipping_page: boolean;
    returns_page: boolean;
    tracking: boolean;
    señales_almacen: boolean;
    partner_3pl: boolean;
  };

  logistica: {
    volumen_estimado_tier: 'unknown' | '50-100' | '100-300' | '300+';
    tipo_cliente: 'B2C' | 'B2B' | 'Mixto';
    destino_probable: string;
    producto_probable: string;
    red_flags?: string;
  };
  
  callPrep: {
    linkedin_empresa?: string;
    contacto_sugerido: string;
    guion: string;
  };

  datosOriginales?: {
    telefono?: string;
    codigoPostal?: string;
    exportImport?: string;
    competidor?: string;
    upsCustomer?: string;
    enterpriseCategory?: string;
  };
  
  historial?: {
    fecha: string;
    usuario: string;
    nota: string;
  }[];

  // Campos deprecados (se mantienen por retrocompatibilidad pero se eliminarán)
  /** @deprecated */
  señales: string[];
  /** @deprecated */
  analisisIA: string;
}
