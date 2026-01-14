
import type { Lead, Etapa, ZonaMadrid } from './types';

function parseCurrency(value: string | null): number {
    if (!value || typeof value !== 'string') return 0;
    // Removes currency symbols, dots for thousands, and replaces comma with a dot for decimals.
    const numberString = value.replace(/€/g, '').replace(/\./g, '').replace(/,/g, '.').trim();
    return parseFloat(numberString) || 0;
}

export const ETAPAS: Etapa[] = ["Nuevo", "Investigando", "Contactado", "Reunión", "Oportunidad", "Descartado"];
export const ZONAS: ZonaMadrid[] = ["Corredor del Henares", "Zona Sur", "Madrid Centro", "Madrid Norte", "Otro"];


export const LEADS_DEMO_RESULTS: Lead[] = [
    {
      "id": "demo_cosmochic",
      "empresa": "CosmoChic Beauty",
      "web": "http://www.cosmochic-beauty.es",
      "sector": "Cosmética",
      "zona": "Madrid Centro",
      "direccion": "Calle de Serrano, 45, 28001 Madrid",
      "coordenadas": { "lat": 40.428, "lng": -3.688 },
      "cif": "B88123456",
      "facturacionAnual": 2500000,
      "rangoEmpleados": "C. 6 - 10",
      "score": 92,
      "etapa": "Nuevo",
      "enriquecidoEn": new Date().toISOString(),
      "decision": {
        "razon": "Fuerte presencia online (Shopify), venta internacional confirmada y sector de alto crecimiento.",
        "confianza": "Alta"
      },
      "resumen": {
        "que_hace": "CosmoChic Beauty es una marca de cosmética vegana y cruelty-free dirigida a un público joven a través de su e-commerce y redes sociales.",
        "por_que_encaja": "Cumple todos los criterios clave: e-commerce transaccional, envía internacionalmente (confirmado en su web), productos de paquetería estándar y un volumen de ventas estimado alto por su popularidad online.",
        "riesgos": "Competencia alta en el sector. Su principal mercado puede ser nacional, aunque ofrezcan envíos a la UE."
      },
      "icpFit": {
        "madrid_operativo": true,
        "internacional": true,
        "parcel_fit": true,
        "volumen_estimado": true,
        "exclusiones_detectadas": false,
        "gigante_obvio": false
      },
      "evidencias": {
        "stack_ecommerce": "Shopify",
        "idiomas": ["es", "en"],
        "shipping_page": true,
        "returns_page": true,
        "tracking": true,
        "señales_almacen": false,
        "partner_3pl": false,
        "traficoWebEstimado": 75000,
        "enlacesRedesSociales": [
          { "platform": "instagram", "url": "https://instagram.com/cosmochic" },
          { "platform": "tiktok", "url": "https://tiktok.com/@cosmochic" }
        ]
      },
      "logistica": {
        "volumen_estimado_tier": "100-300",
        "tipo_cliente": "B2C",
        "destino_probable": "UE (Francia, Alemania, Italia)",
        "producto_probable": "Maquillaje, cremas, serums.",
        "red_flags": "Ninguno detectado."
      },
      "callPrep": {
        "linkedin_empresa": "https://linkedin.com/company/cosmochic-beauty",
        "contacto_sugerido": "Director/a de E-commerce o de Operaciones",
        "guion": "Hola, he visto el increíble crecimiento de CosmoChic en redes. Con vuestra expansión internacional, ¿cómo estáis gestionando los picos de demanda en la logística para asegurar la entrega en 48h que prometéis?"
      },
      "metricasFinancieras": {
        "facturacionAnual": 2500000,
        "crecimientoVentas": 25.5
      },
      "metricasRiesgo": {
        "ratingPredictivo": 85,
        "limiteCreditoRecomendado": 75000,
        "paydex": 15
      },
      "fuentes": [
        { "dato": "Venta Internacional", "nombre": "cosmochic-beauty.es", "url": "http://www.cosmochic-beauty.es/shipping" },
        { "dato": "Stack Tecnológico", "nombre": "BuiltWith", "url": "https://builtwith.com/cosmochic-beauty.es" }
      ]
    },
    {
      "id": "demo_ecothreads",
      "empresa": "EcoThreads Apparel",
      "web": "http://www.ecothreads.io",
      "sector": "Moda Sostenible",
      "zona": "Corredor del Henares",
      "direccion": "Avenida de la Industria, 12, 28823 Coslada, Madrid",
      "coordenadas": { "lat": 40.428, "lng": -3.535 },
      "cif": "B87987654",
      "facturacionAnual": 850000,
      "rangoEmpleados": "B. 3 - 5",
      "score": 78,
      "etapa": "Nuevo",
      "enriquecidoEn": new Date().toISOString(),
      "decision": {
        "razon": "Nichode mercado en crecimiento y actividad de exportación, aunque con un volumen aún moderado.",
        "confianza": "Media"
      },
      "resumen": {
        "que_hace": "EcoThreads Apparel vende ropa y accesorios fabricados con materiales reciclados y orgánicos. Su mercado es principalmente online.",
        "por_que_encaja": "El modelo es 100% e-commerce, los productos son ideales para paquetería y hay evidencia de envíos a Portugal y Francia. Su ubicación en Coslada es ideal para la logística.",
        "riesgos": "Facturación por debajo de 1M€, lo que puede limitar el volumen diario. Podrían estar usando ya un 3PL pequeño."
      },
      "icpFit": {
        "madrid_operativo": true,
        "internacional": true,
        "parcel_fit": true,
        "volumen_estimado": 'unknown',
        "exclusiones_detectadas": false,
        "gigante_obvio": false
      },
      "evidencias": {
        "stack_ecommerce": "WooCommerce",
        "idiomas": ["es", "pt"],
        "shipping_page": true,
        "returns_page": false,
        "tracking": false,
        "señales_almacen": true,
        "partner_3pl": false,
        "traficoWebEstimado": 25000,
         "enlacesRedesSociales": [
          { "platform": "instagram", "url": "https://instagram.com/ecothreads" }
        ]
      },
      "logistica": {
        "volumen_estimado_tier": "50-100",
        "tipo_cliente": "B2C",
        "destino_probable": "Península, Portugal, Francia",
        "producto_probable": "Camisetas, sudaderas, bolsas de tela."
      },
      "callPrep": {
        "linkedin_empresa": "https://linkedin.com/company/ecothreads-apparel",
        "contacto_sugerido": "Fundador/a o CEO",
        "guion": "Hola, soy un gran admirador de vuestro enfoque en la moda sostenible. A medida que crecéis en Europa, ¿habéis evaluado cómo una logística más eficiente podría reducir aún más vuestra huella de carbono?"
      },
      "metricasFinancieras": {
        "facturacionAnual": 850000,
        "crecimientoVentas": 45.1
      },
      "metricasRiesgo": {
        "ratingPredictivo": 75,
        "limiteCreditoRecomendado": 30000,
        "paydex": 5
      },
      "fuentes": [
        { "dato": "Oferta de Empleo Logístico", "nombre": "LinkedIn Jobs", "url": "https://linkedin.com/jobs/ecothreads-almacen" },
        { "dato": "Stack Tecnológico", "nombre": "Wappalyzer", "url": "https://www.wappalyzer.com/lookup/ecothreads.io" }
      ]
    }
]


export const LEADS: Lead[] = [
  {
    "id": "lead_1",
    "empresa": "ZZEN LABS SL.",
    "web": "",
    "sector": "Apparel and Consumer Goods",
    "zona": "Madrid Centro",
    "direccion": "MADRID, 28006",
    "coordenadas": { "lat": 40.4316, "lng": -3.6844 },
    "cif": "B19975358",
    "subIndustria": "5961 - Catalog and Mail-order Houses",
    "facturacionAnual": 43046.00,
    "rangoEmpleados": "A. 1 - 2",
    "score": 45,
    "etapa": "Nuevo",
    "decision": {
      "razon": "Facturación baja, microempresa con probable bajo volumen.",
      "confianza": "Alta"
    },
    "resumen": {
      "que_hace": "Empresa de venta por catálogo y correo en el sector de bienes de consumo y ropa.",
      "por_que_encaja": "El modelo de negocio implica envíos, pero la escala parece muy pequeña.",
      "riesgos": "Volumen de envíos probablemente muy por debajo del objetivo de 50/día."
    },
    "icpFit": {
      "madrid_operativo": true,
      "internacional": 'unknown',
      "parcel_fit": true,
      "volumen_estimado": false,
      "exclusiones_detectadas": false,
      "gigante_obvio": false
    },
    "evidencias": { "shipping_page": false, "returns_page": false, "tracking": false, "señales_almacen": false, "partner_3pl": false },
    "logistica": {
      "volumen_estimado_tier": "unknown",
      "tipo_cliente": "B2C",
      "destino_probable": "Nacional",
      "producto_probable": "Ropa y bienes de consumo"
    },
    "callPrep": {
      "contacto_sugerido": "Gerente o Fundador",
      "guion": "Hola, vemos que operan en el sector de venta por catálogo. Quería entender cómo gestionan su logística actual."
    },
    "datosOriginales": {
      "cif": "B19975358",
      "codigoPostal": "28006",
      "telefono": "1e+18",
      "exportImport": "Data Not Available",
      "upsCustomer": "NO",
      "enterpriseCategory": "1. Micro"
    },
    "historial": [],
    "señales": [],
    "analisisIA": ""
  },
  {
    "id": "lead_2",
    "empresa": "ZYXEL COMMUNICATIONS IBERIA SL.",
    "web": "",
    "sector": "High Tech",
    "zona": "Madrid Centro",
    "direccion": "MADRID, 28022",
    "coordenadas": { "lat": 40.4339, "lng": -3.6198 },
    "cif": "B66112681",
    "subIndustria": "5065 - Electronic Parts and Equipment, Nec",
    "facturacionAnual": 9323532.00,
    "rangoEmpleados": "B. 3 - 5",
    "score": 88,
    "etapa": "Investigando",
    "decision": {
      "razon": "Alta facturación en sector de electrónica, potencial para distribución B2B.",
      "confianza": "Media"
    },
    "resumen": {
      "que_hace": "Filial ibérica de Zyxel, proveedor de soluciones de redes y comunicaciones.",
      "por_que_encaja": "La distribución de equipos electrónicos a nivel nacional/internacional puede generar un volumen de paquetería B2B considerable. Su facturación es muy elevada.",
      "riesgos": "El modelo puede ser de grandes envíos a mayoristas (pallets) y no paquetería diaria."
    },
    "icpFit": {
      "madrid_operativo": true,
      "internacional": 'unknown',
      "parcel_fit": 'unknown',
      "volumen_estimado": 'unknown',
      "exclusiones_detectadas": false,
      "gigante_obvio": false
    },
    "evidencias": { "shipping_page": false, "returns_page": false, "tracking": false, "señales_almacen": false, "partner_3pl": false },
    "logistica": {
      "volumen_estimado_tier": "unknown",
      "tipo_cliente": "B2B",
      "destino_probable": "Península",
      "producto_probable": "Routers, switches, equipos de red"
    },
    "callPrep": {
      "contacto_sugerido": "Director de Logística o Canal de Distribución",
      "guion": "Hola, con una facturación como la vuestra en Iberia, entiendo que la distribución de equipos Zyxel es un gran reto. ¿Cómo gestionan la paquetería para sus partners?"
    },
    "datosOriginales": {
      "cif": "B66112681",
      "codigoPostal": "28022",
      "telefono": "9.11792e+08",
      "exportImport": "Data Not Available",
      "upsCustomer": "NO",
      "enterpriseCategory": "3. Medium"
    },
    "historial": [],
    "señales": [],
    "analisisIA": ""
  },
  {
    "id": "lead_3",
    "empresa": "ZYXDENT CENTRO DIGITAL SL.",
    "web": "",
    "sector": "Healthcare",
    "zona": "Madrid Centro",
    "direccion": "MADRID, 28031",
    "coordenadas": { "lat": 40.386, "lng": -3.6455 },
    "cif": "B72717168",
    "subIndustria": "3841 - Surgical and Medical Instruments",
    "facturacionAnual": 65009.00,
    "rangoEmpleados": "A. 1 - 2",
    "score": 52,
    "etapa": "Nuevo",
    "decision": {
      "razon": "Empresa de instrumental médico, pero muy pequeña y con facturación baja.",
      "confianza": "Alta"
    },
    "resumen": {
      "que_hace": "Centro digital enfocado en instrumentos quirúrgicos y médicos.",
      "por_que_encaja": "El sector salud a menudo requiere envíos urgentes y de alto valor.",
      "riesgos": "El tamaño (microempresa) y baja facturación sugieren un volumen de envíos muy bajo."
    },
    "icpFit": {
      "madrid_operativo": true,
      "internacional": 'unknown',
      "parcel_fit": true,
      "volumen_estimado": false,
      "exclusiones_detectadas": false,
      "gigante_obvio": false
    },
    "evidencias": { "shipping_page": false, "returns_page": false, "tracking": false, "señales_almacen": false, "partner_3pl": false },
    "logistica": {
      "volumen_estimado_tier": "unknown",
      "tipo_cliente": "B2B",
      "destino_probable": "Nacional",
      "producto_probable": "Instrumental médico"
    },
    "callPrep": {
      "contacto_sugerido": "Gerente",
      "guion": "Hola, quería saber cómo gestionan el envío de su instrumental médico a las clínicas con las que trabajan."
    },
    "datosOriginales": {
      "cif": "B72717168",
      "codigoPostal": "28031",
      "telefono": "9.1757e+08",
      "exportImport": "Data Not Available",
      "upsCustomer": "NO",
      "enterpriseCategory": "1. Micro"
    },
    "historial": [],
    "señales": [],
    "analisisIA": ""
  },
  {
    "id": "lead_4",
    "empresa": "ZYTEC EUROPA S.L.",
    "web": "http://www.zytec.es",
    "sector": "Industrial Products",
    "zona": "Otro",
    "direccion": "LAS ROZAS DE MADRID, 28290",
    "coordenadas": { "lat": 40.5229, "lng": -3.873 },
    "cif": "B85212405",
    "subIndustria": "5084 - Industrial Machinery and Equipment",
    "facturacionAnual": 3610678.00,
    "rangoEmpleados": "C. 6 - 10",
    "score": 94,
    "etapa": "Oportunidad",
    "decision": {
      "razon": "Facturación sólida, sector industrial y actividad de 'Imports/Exports' explícita.",
      "confianza": "Alta"
    },
    "resumen": {
      "que_hace": "Empresa de maquinaria y equipamiento industrial.",
      "por_que_encaja": "El campo 'Export/Import' confirma su actividad internacional. La facturación de >3M€ sugiere un volumen de operaciones considerable. El envío de maquinaria y repuestos encaja con la paquetería.",
      "riesgos": "Algunos equipos podrían ser demasiado pesados o grandes (flete), hay que validarlo."
    },
    "icpFit": {
      "madrid_operativo": true,
      "internacional": true,
      "parcel_fit": 'unknown',
      "volumen_estimado": true,
      "exclusiones_detectadas": false,
      "gigante_obvio": false
    },
    "evidencias": { "shipping_page": true, "returns_page": false, "tracking": false, "señales_almacen": true, "partner_3pl": false },
    "logistica": {
      "volumen_estimado_tier": "50-100",
      "tipo_cliente": "B2B",
      "destino_probable": "Internacional",
      "producto_probable": "Maquinaria industrial, repuestos"
    },
    "callPrep": {
      "contacto_sugerido": "Director de Operaciones o Export Manager",
      "guion": "Hola, veo en vuestra web que sois expertos en maquinaria industrial y que tenéis actividad de exportación. Quería presentarme porque nos especializamos en optimizar la logística para este tipo de envíos."
    },
    "datosOriginales": {
      "cif": "B85212405",
      "codigoPostal": "28290",
      "telefono": "9.1634e+08",
      "exportImport": "Imports/Exports",
      "upsCustomer": "NO",
      "enterpriseCategory": "2. Small"
    },
    "historial": [],
    "señales": [],
    "analisisIA": ""
  },
  {
    "id": "lead_5",
    "empresa": "ZYTE DATA SPAIN SL.",
    "web": "",
    "sector": "High Tech",
    "zona": "Madrid Centro",
    "direccion": "MADRID, 28001",
    "coordenadas": { "lat": 40.4241, "lng": -3.688 },
    "cif": "B88127915",
    "subIndustria": "7379 - Computer Related Services, Nec",
    "facturacionAnual": 106922.00,
    "rangoEmpleados": "A. 1 - 2",
    "score": 55,
    "etapa": "Descartado",
    "decision": {
      "razon": "Empresa de servicios informáticos. Probablemente no envía paquetes físicos.",
      "confianza": "Alta"
    },
    "resumen": {
      "que_hace": "Servicios relacionados con la informática y datos.",
      "por_que_encaja": "No encaja. Es una empresa de servicios, no de productos físicos.",
      "riesgos": "El modelo de negocio no implica logística de paquetería."
    },
    "icpFit": {
      "madrid_operativo": true,
      "internacional": 'unknown',
      "parcel_fit": false,
      "volumen_estimado": false,
      "exclusiones_detectadas": true,
      "gigante_obvio": false
    },
    "evidencias": { "shipping_page": false, "returns_page": false, "tracking": false, "señales_almacen": false, "partner_3pl": false },
    "logistica": {
      "volumen_estimado_tier": "unknown",
      "tipo_cliente": "B2C",
      "destino_probable": "N/A",
      "producto_probable": "N/A"
    },
    "callPrep": {
      "contacto_sugerido": "N/A",
      "guion": "N/A"
    },
    "datosOriginales": {
      "cif": "B88127915",
      "codigoPostal": "28001",
      "telefono": "1e+18",
      "exportImport": "Data Not Available",
      "upsCustomer": "NO",
      "enterpriseCategory": "1. Micro"
    },
    "historial": [],
    "señales": [],
    "analisisIA": ""
  },
  {
    "id": "lead_6",
    "empresa": "ZYRONYS HEALTH SOLUTIONS SL.",
    "web": "",
    "sector": "High Tech",
    "zona": "Madrid Centro",
    "direccion": "MADRID, 28001",
    "coordenadas": { "lat": 40.4241, "lng": -3.688 },
    "cif": "B56735905",
    "subIndustria": "7379 - Computer Related Services, Nec",
    "facturacionAnual": 41289.00,
    "rangoEmpleados": "A. 1 - 2",
    "score": 48,
    "etapa": "Descartado",
    "decision": {
      "razon": "Servicios informáticos para el sector salud. No envía productos físicos.",
      "confianza": "Alta"
    },
    "resumen": {
      "que_hace": "Soluciones y servicios informáticos para el sector de la salud.",
      "por_que_encaja": "No encaja. El modelo de negocio se basa en software o servicios, no en productos físicos.",
      "riesgos": "Sin logística de paquetería."
    },
    "icpFit": {
      "madrid_operativo": true,
      "internacional": false,
      "parcel_fit": false,
      "volumen_estimado": false,
      "exclusiones_detectadas": true,
      "gigante_obvio": false
    },
    "evidencias": { "shipping_page": false, "returns_page": false, "tracking": false, "señales_almacen": false, "partner_3pl": false },
    "logistica": {
      "volumen_estimado_tier": "unknown",
      "tipo_cliente": "B2C",
      "destino_probable": "N/A",
      "producto_probable": "N/A"
    },
    "callPrep": {
      "contacto_sugerido": "N/A",
      "guion": "N/A"
    },
    "datosOriginales": {
      "cif": "B56735905",
      "codigoPostal": "28001",
      "telefono": "1e+18",
      "exportImport": "Data Not Available",
      "upsCustomer": "NO",
      "enterpriseCategory": "1. Micro"
    },
    "historial": [],
    "señales": [],
    "analisisIA": ""
  },
  {
    "id": "lead_7",
    "empresa": "ZYRCULAR PLANT SLU",
    "web": "",
    "sector": "Other",
    "zona": "Madrid Centro",
    "direccion": "MADRID, 28001",
    "coordenadas": { "lat": 40.4241, "lng": -3.688 },
    "cif": "B88564448",
    "subIndustria": "2099 - Food Preparations, Nec",
    "facturacionAnual": 1672638.00,
    "rangoEmpleados": "F. 51 - 100",
    "score": 60,
    "etapa": "Descartado",
    "decision": {
      "razon": "Preparados alimenticios, lo cual es una exclusión (riesgo de cadena de frío/frescos).",
      "confianza": "Alta"
    },
    "resumen": {
      "que_hace": "Produce y distribuye preparados alimenticios.",
      "por_que_encaja": "Buen tamaño de empresa y facturación, con actividad de importación.",
      "riesgos": "El producto ('Food Preparations') está en la lista de exclusiones por riesgo de requerir cadena de frío."
    },
    "icpFit": {
      "madrid_operativo": true,
      "internacional": true,
      "parcel_fit": 'unknown',
      "volumen_estimado": 'unknown',
      "exclusiones_detectadas": true,
      "gigante_obvio": false
    },
    "evidencias": { "shipping_page": false, "returns_page": false, "tracking": false, "señales_almacen": true, "partner_3pl": false },
    "logistica": {
      "volumen_estimado_tier": "unknown",
      "tipo_cliente": "B2B",
      "destino_probable": "Internacional",
      "producto_probable": "Alimentos preparados"
    },
    "callPrep": {
      "contacto_sugerido": "N/A",
      "guion": "N/A"
    },
    "datosOriginales": {
      "cif": "B88564448",
      "codigoPostal": "28001",
      "telefono": "1e+18",
      "exportImport": "Imports",
      "upsCustomer": "NO",
      "enterpriseCategory": "1. Micro"
    },
    "historial": [],
    "señales": [],
    "analisisIA": ""
  },
  {
    "id": "lead_8",
    "empresa": "ZYLARIS SOFTWARE SL.",
    "web": "",
    "sector": "High Tech",
    "zona": "Madrid Centro",
    "direccion": "MADRID, 28044",
    "coordenadas": { "lat": 40.3888, "lng": -3.7486 },
    "cif": "B75957613",
    "subIndustria": "7379 - Computer Related Services, Nec",
    "facturacionAnual": 43046.00,
    "rangoEmpleados": "A. 1 - 2",
    "score": 46,
    "etapa": "Descartado",
    "decision": {
      "razon": "Empresa de software, sin envío de productos físicos.",
      "confianza": "Alta"
    },
    "resumen": {
      "que_hace": "Desarrollo de software y servicios informáticos.",
      "por_que_encaja": "No encaja, es una empresa de servicios digitales.",
      "riesgos": "Modelo de negocio no requiere paquetería."
    },
    "icpFit": {
      "madrid_operativo": true,
      "internacional": false,
      "parcel_fit": false,
      "volumen_estimado": false,
      "exclusiones_detectadas": true,
      "gigante_obvio": false
    },
    "evidencias": { "shipping_page": false, "returns_page": false, "tracking": false, "señales_almacen": false, "partner_3pl": false },
    "logistica": {
      "volumen_estimado_tier": "unknown",
      "tipo_cliente": "B2C",
      "destino_probable": "N/A",
      "producto_probable": "N/A"
    },
    "callPrep": {
      "contacto_sugerido": "N/A",
      "guion": "N/A"
    },
    "datosOriginales": {
      "cif": "B75957613",
      "codigoPostal": "28044",
      "telefono": "1e+18",
      "exportImport": "Data Not Available",
      "upsCustomer": "NO",
      "enterpriseCategory": "1. Micro"
    },
    "historial": [],
    "señales": [],
    "analisisIA": ""
  },
  {
    "id": "lead_9",
    "empresa": "ZYL TECNOLOGIA, CONSULTORIA E INVERSIONES SL.",
    "web": "No website disponible",
    "sector": "High Tech",
    "zona": "Madrid Centro",
    "direccion": "MADRID, 28043",
    "coordenadas": { "lat": 40.4619, "lng": -3.6393 },
    "cif": "B87632675",
    "subIndustria": "7379 - Computer Related Services, Nec",
    "facturacionAnual": 1066855.00,
    "rangoEmpleados": "C. 6 - 10",
    "score": 65,
    "etapa": "Investigando",
    "decision": {
      "razon": "Consultoría tecnológica con buena facturación, pero el modelo de negocio es incierto.",
      "confianza": "Baja"
    },
    "resumen": {
      "que_hace": "Consultoría e inversiones en tecnología.",
      "por_que_encaja": "La facturación de >1M€ es interesante.",
      "riesgos": "Es muy probable que sea una empresa de servicios puros, sin logística de productos."
    },
    "icpFit": {
      "madrid_operativo": true,
      "internacional": false,
      "parcel_fit": 'unknown',
      "volumen_estimado": 'unknown',
      "exclusiones_detectadas": false,
      "gigante_obvio": false
    },
    "evidencias": { "shipping_page": false, "returns_page": false, "tracking": false, "señales_almacen": false, "partner_3pl": false },
    "logistica": {
      "volumen_estimado_tier": "unknown",
      "tipo_cliente": "B2C",
      "destino_probable": "N/A",
      "producto_probable": "N/A"
    },
    "callPrep": {
      "contacto_sugerido": "Gerente",
      "guion": "Hola, quería entender un poco mejor el modelo de negocio de ZYL, ¿vuestra consultoría implica la distribución de algún tipo de hardware o producto?"
    },
    "datosOriginales": {
      "cif": "B87632675",
      "codigoPostal": "28043",
      "telefono": "915360503",
      "exportImport": "Data Not Available",
      "upsCustomer": "NO"
    },
    "historial": [],
    "señales": [],
    "analisisIA": ""
  },
  {
    "id": "lead_10",
    "empresa": "ZYCRA CONSULTING SL",
    "web": "",
    "sector": "Professional Services",
    "zona": "Madrid Centro",
    "direccion": "MADRID, 28033",
    "coordenadas": { "lat": 40.4637, "lng": -3.6494 },
    "cif": "B83573998",
    "subIndustria": "8721 - Accounting, auditing, and bookkeeping",
    "facturacionAnual": 83938.00,
    "rangoEmpleados": "A. 1 - 2",
    "score": 40,
    "etapa": "Descartado",
    "decision": {
      "razon": "Servicios profesionales (contabilidad). No envía productos.",
      "confianza": "Alta"
    },
    "resumen": {
      "que_hace": "Servicios de contabilidad, auditoría y teneduría de libros.",
      "por_que_encaja": "No encaja. Es una empresa de servicios.",
      "riesgos": "Modelo de negocio 100% digital o de servicios, sin paquetería."
    },
    "icpFit": {
      "madrid_operativo": true,
      "internacional": false,
      "parcel_fit": false,
      "volumen_estimado": false,
      "exclusiones_detectadas": true,
      "gigante_obvio": false
    },
    "evidencias": { "shipping_page": false, "returns_page": false, "tracking": false, "señales_almacen": false, "partner_3pl": false },
    "logistica": {
      "volumen_estimado_tier": "unknown",
      "tipo_cliente": "B2C",
      "destino_probable": "N/A",
      "producto_probable": "N/A"
    },
    "callPrep": {
      "contacto_sugerido": "N/A",
      "guion": "N/A"
    },
    "datosOriginales": {
      "cif": "B83573998",
      "codigoPostal": "28033",
      "telefono": "1e+18",
      "exportImport": "Data Not Available",
      "upsCustomer": "NO",
      "enterpriseCategory": "1. Micro"
    },
    "historial": [],
    "señales": [],
    "analisisIA": ""
  },
  {
    "id": "lead_11",
    "empresa": "ZYC LITHIUM BATTERIES SL.",
    "web": "",
    "sector": "High Tech",
    "zona": "Madrid Centro",
    "direccion": "MADRID, 28027",
    "coordenadas": { "lat": 40.4357, "lng": -3.6491 },
    "cif": "B10771137",
    "subIndustria": "5065 - Electronic Parts and Equipment, Nec",
    "facturacionAnual": 72717.00,
    "rangoEmpleados": "A. 1 - 2",
    "score": 62,
    "etapa": "Descartado",
    "decision": {
      "razon": "Venta de baterías de litio, que son consideradas mercancías peligrosas (DGR).",
      "confianza": "Alta"
    },
    "resumen": {
      "que_hace": "Venta y distribución de baterías de litio.",
      "por_que_encaja": "La venta de componentes electrónicos encaja con la paquetería.",
      "riesgos": "Las baterías de litio son mercancías peligrosas (DGR) para el transporte aéreo, una exclusión clave."
    },
    "icpFit": {
      "madrid_operativo": true,
      "internacional": 'unknown',
      "parcel_fit": true,
      "volumen_estimado": 'unknown',
      "exclusiones_detectadas": true,
      "gigante_obvio": false
    },
    "evidencias": { "shipping_page": false, "returns_page": false, "tracking": false, "señales_almacen": false, "partner_3pl": false },
    "logistica": {
      "volumen_estimado_tier": "unknown",
      "tipo_cliente": "B2B",
      "destino_probable": "Nacional",
      "producto_probable": "Baterías de litio"
    },
    "callPrep": {
      "contacto_sugerido": "N/A",
      "guion": "N/A"
    },
    "datosOriginales": {
      "cif": "B10771137",
      "codigoPostal": "28027",
      "telefono": "1e+18",
      "exportImport": "Data Not Available",
      "upsCustomer": "YES",
      "enterpriseCategory": "1. Micro"
    },
    "historial": [],
    "señales": [],
    "analisisIA": ""
  },
  {
    "id": "lead_12",
    "empresa": "ZWIPIT SA",
    "web": "",
    "sector": "High Tech",
    "zona": "Otro",
    "direccion": "LAS ROZAS DE MADRID, 28232",
    "coordenadas": { "lat": 40.4996, "lng": -3.8821 },
    "cif": "A85734580",
    "subIndustria": "5065 - Electronic Parts and Equipment, Nec",
    "facturacionAnual": 1217480.00,
    "rangoEmpleados": "D. 11 - 20",
    "score": 92,
    "etapa": "Contactado",
    "decision": {
      "razon": "Empresa de recompra de electrónica con facturación >1M€ y actividad de 'Imports/Exports'.",
      "confianza": "Alta"
    },
    "resumen": {
      "que_hace": "Recompra y venta de dispositivos electrónicos usados (móviles, tablets).",
      "por_que_encaja": "El modelo de negocio implica una logística inversa y directa muy activa. La facturación y el tamaño son buenos, y la actividad de exportación está confirmada.",
      "riesgos": "Márgenes ajustados en el sector de segunda mano."
    },
    "icpFit": {
      "madrid_operativo": true,
      "internacional": true,
      "parcel_fit": true,
      "volumen_estimado": true,
      "exclusiones_detectadas": false,
      "gigante_obvio": false
    },
    "evidencias": { "shipping_page": true, "returns_page": true, "tracking": true, "señales_almacen": true, "partner_3pl": false },
    "logistica": {
      "volumen_estimado_tier": "100-300",
      "tipo_cliente": "Mixto",
      "destino_probable": "UE",
      "producto_probable": "Electrónica de consumo"
    },
    "callPrep": {
      "contacto_sugerido": "Director de Logística o Supply Chain",
      "guion": "Hola, veo que Zwipit tiene un modelo de negocio muy interesante con la electrónica reacondicionada y que operan internacionalmente. ¿Cómo gestionan actualmente la logística, tanto de entrada como de salida, para ser competitivos?"
    },
    "datosOriginales": {
      "cif": "A85734580",
      "codigoPostal": "28232",
      "telefono": "9.12777e+08",
      "exportImport": "Imports/Exports",
      "upsCustomer": "NO",
      "enterpriseCategory": "1. Micro"
    },
    "historial": [],
    "señales": [],
    "analisisIA": ""
  },
  {
    "id": "lead_13",
    "empresa": "ZWARK GLOBAL SL.",
    "web": "",
    "sector": "Apparel and Consumer Goods",
    "zona": "Madrid Centro",
    "direccion": "MADRID, 28014",
    "coordenadas": { "lat": 40.4124, "lng": -3.6953 },
    "cif": "B09865064",
    "subIndustria": "5021 - Furniture",
    "facturacionAnual": 242460.00,
    "rangoEmpleados": "A. 1 - 2",
    "score": 68,
    "etapa": "Investigando",
    "decision": {
      "razon": "Venta de muebles, lo que puede implicar envíos de gran tamaño.",
      "confianza": "Media"
    },
    "resumen": {
      "que_hace": "Comercio de muebles.",
      "por_que_encaja": "El e-commerce de muebles está en auge.",
      "riesgos": "Los muebles a menudo exceden las dimensiones y peso de la paquetería estándar, requiriendo servicios de 'freight' (flete)."
    },
    "icpFit": {
      "madrid_operativo": true,
      "internacional": 'unknown',
      "parcel_fit": false,
      "volumen_estimado": 'unknown',
      "exclusiones_detectadas": false,
      "gigante_obvio": false
    },
    "evidencias": { "shipping_page": false, "returns_page": false, "tracking": false, "señales_almacen": false, "partner_3pl": false },
    "logistica": {
      "volumen_estimado_tier": "unknown",
      "tipo_cliente": "B2B",
      "destino_probable": "Nacional",
      "producto_probable": "Muebles"
    },
    "callPrep": {
      "contacto_sugerido": "Gerente",
      "guion": "Hola, quería entender si vuestra línea de muebles se gestiona por paquetería o si trabajan principalmente con transporte de mercancías pesadas."
    },
    "datosOriginales": {
      "cif": "B09865064",
      "codigoPostal": "28014",
      "telefono": "6.97415e+08",
      "exportImport": "Data Not Available",
      "upsCustomer": "NO",
      "enterpriseCategory": "1. Micro"
    },
    "historial": [],
    "señales": [],
    "analisisIA": ""
  },
  {
    "id": "lead_14",
    "empresa": "ZV APAC SL.",
    "web": "",
    "sector": "Professional Services",
    "zona": "Madrid Centro",
    "direccion": "MADRID, 28015",
    "coordenadas": { "lat": 40.428, "lng": -3.7126 },
    "cif": "B09725466",
    "subIndustria": "8721 - Accounting, auditing, and bookkeeping",
    "facturacionAnual": 36108.00,
    "rangoEmpleados": "A. 1 - 2",
    "score": 41,
    "etapa": "Descartado",
    "decision": {
      "razon": "Servicios profesionales (contabilidad), sin envío de productos.",
      "confianza": "Alta"
    },
    "resumen": {
      "que_hace": "Empresa de servicios de contabilidad y auditoría.",
      "por_que_encaja": "No encaja. Modelo de negocio de servicios.",
      "riesgos": "Sin logística de productos físicos."
    },
    "icpFit": {
      "madrid_operativo": true,
      "internacional": false,
      "parcel_fit": false,
      "volumen_estimado": false,
      "exclusiones_detectadas": true,
      "gigante_obvio": false
    },
    "evidencias": { "shipping_page": false, "returns_page": false, "tracking": false, "señales_almacen": false, "partner_3pl": false },
    "logistica": {
      "volumen_estimado_tier": "unknown",
      "tipo_cliente": "B2C",
      "destino_probable": "N/A",
      "producto_probable": "N/A"
    },
    "callPrep": {
      "contacto_sugerido": "N/A",
      "guion": "N/A"
    },
    "datosOriginales": {
      "cif": "B09725466",
      "codigoPostal": "28015",
      "telefono": "1e+18",
      "exportImport": "Data Not Available",
      "upsCustomer": "NO",
      "enterpriseCategory": "1. Micro"
    },
    "historial": [],
    "señales": [],
    "analisisIA": ""
  },
  {
    "id": "lead_15",
    "empresa": "ZUTTO SL.",
    "web": "",
    "sector": "Apparel and Consumer Goods",
    "zona": "Otro",
    "direccion": "LAS ROZAS DE MADRID, 28232",
    "coordenadas": { "lat": 40.4996, "lng": -3.8821 },
    "cif": "B87387957",
    "subIndustria": "5719 - Miscellaneous Homefurnishings",
    "facturacionAnual": 418938.00,
    "rangoEmpleados": "B. 3 - 5",
    "score": 82,
    "etapa": "Nuevo",
    "decision": {
      "razon": "Artículos para el hogar con actividad de 'Imports/Exports' y facturación decente.",
      "confianza": "Media"
    },
    "resumen": {
      "que_hace": "Venta de artículos variados para el hogar.",
      "por_que_encaja": "El campo 'Export/Import' es una señal positiva. La facturación es saludable para una empresa pequeña, lo que podría indicar un buen volumen de e-commerce.",
      "riesgos": "La categoría 'miscellaneous' es muy amplia, hay que investigar qué tipo de productos venden para asegurar que son aptos para paquetería."
    },
    "icpFit": {
      "madrid_operativo": true,
      "internacional": true,
      "parcel_fit": 'unknown',
      "volumen_estimado": 'unknown',
      "exclusiones_detectadas": false,
      "gigante_obvio": false
    },
    "evidencias": { "shipping_page": false, "returns_page": false, "tracking": false, "señales_almacen": false, "partner_3pl": false },
    "logistica": {
      "volumen_estimado_tier": "50-100",
      "tipo_cliente": "B2C",
      "destino_probable": "Internacional",
      "producto_probable": "Artículos para el hogar"
    },
    "callPrep": {
      "contacto_sugerido": "E-commerce Manager o Gerente",
      "guion": "Hola, vemos que en Zutto tienen actividad de importación/exportación. Nos gustaría saber cómo gestionan la logística para vuestra gama de productos del hogar."
    },
    "datosOriginales": {
      "cif": "B87387957",
      "codigoPostal": "28232",
      "telefono": "1e+18",
      "exportImport": "Imports/Exports",
      "upsCustomer": "NO",
      "enterpriseCategory": "1. Micro"
    },
    "historial": [],
    "señales": [],
    "analisisIA": ""
  }
]
