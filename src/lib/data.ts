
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
        "madrid_operativo": { value: true },
        "internacional": { value: true },
        "parcel_fit": { value: true },
        "volumen_estimado": { value: true },
        "exclusiones_detectadas": false,
        "gigante_obvio": false
      },
      "evidencias": {
        "stack_ecommerce": { value: "Shopify" },
        "idiomas": { value: ["es", "en"] },
        "shipping_page": { value: true },
        "returns_page": { value: true },
        "tracking": { value: true },
        "señales_almacen": { value: false },
        "partner_3pl": { value: false },
        "enlacesRedesSociales": { value: [
          { "platform": "instagram", "url": "https://instagram.com/cosmochic" },
          { "platform": "tiktok", "url": "https://tiktok.com/@cosmochic" }
        ]}
      },
      "logistica": {
        "volumen_estimado_tier": { value: "100-300" },
        "tipo_cliente": { value: "B2C" },
        "destino_probable": { value: "UE (Francia, Alemania, Italia)" },
        "producto_probable": { value: "Maquillaje, cremas, serums." },
        "red_flags": { value: "Ninguno detectado." }
      },
      "callPrep": {
        "linkedin_empresa": "https://linkedin.com/company/cosmochic-beauty",
        "contacto_sugerido": "Director/a de E-commerce o de Operaciones",
        "guion": "Hola, he visto el increíble crecimiento de CosmoChic en redes. Con vuestra expansión internacional, ¿cómo estáis gestionando los picos de demanda en la logística para asegurar la entrega en 48h que prometéis?"
      },
      "metricasFinancieras": {
        "facturacionAnual": { value: 2500000 },
        "crecimientoVentas": { value: 25.5 }
      },
      "metricasRiesgo": {
        "ratingPredictivo": { value: 85 },
        "limiteCreditoRecomendado": { value: 75000 },
        "paydex": { value: 15 }
      },
      "fuentes": [
        { "id": "fuente1", "dato": "Venta Internacional", "nombre": "cosmochic-beauty.es", "url": "http://www.cosmochic-beauty.es/shipping" },
        { "id": "fuente2", "dato": "Stack Tecnológico", "nombre": "BuiltWith", "url": "https://builtwith.com/cosmochic-beauty.es" }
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
        "madrid_operativo": { value: true },
        "internacional": { value: true },
        "parcel_fit": { value: true },
        "volumen_estimado": { value: 'unknown' },
        "exclusiones_detectadas": false,
        "gigante_obvio": false
      },
      "evidencias": {
        "stack_ecommerce": { value: "WooCommerce" },
        "idiomas": { value: ["es", "pt"] },
        "shipping_page": { value: true },
        "returns_page": { value: false },
        "tracking": { value: false },
        "señales_almacen": { value: true },
        "partner_3pl": { value: false },
         "enlacesRedesSociales": { value: [
          { "platform": "instagram", "url": "https://instagram.com/ecothreads" }
        ]}
      },
      "logistica": {
        "volumen_estimado_tier": { value: "50-100" },
        "tipo_cliente": { value: "B2C" },
        "destino_probable": { value: "Península, Portugal, Francia" },
        "producto_probable": { value: "Camisetas, sudaderas, bolsas de tela." }
      },
      "callPrep": {
        "linkedin_empresa": "https://linkedin.com/company/ecothreads-apparel",
        "contacto_sugerido": "Fundador/a o CEO",
        "guion": "Hola, soy un gran admirador de vuestro enfoque en la moda sostenible. A medida que crecéis en Europa, ¿habéis evaluado cómo una logística más eficiente podría reducir aún más vuestra huella de carbono?"
      },
      "metricasFinancieras": {
        "facturacionAnual": { value: 850000 },
        "crecimientoVentas": { value: 45.1 }
      },
      "metricasRiesgo": {
        "ratingPredictivo": { value: 75 },
        "limiteCreditoRecomendado": { value: 30000 },
        "paydex": { value: 5 }
      },
      "fuentes": [
        { "id": "fuente3", "dato": "Oferta de Empleo Logístico", "nombre": "LinkedIn Jobs", "url": "https://linkedin.com/jobs/ecothreads-almacen" },
        { "id": "fuente4", "dato": "Stack Tecnológico", "nombre": "Wappalyzer", "url": "https://www.wappalyzer.com/lookup/ecothreads.io" }
      ]
    }
]
