
import type { Lead, Etapa } from './types';

export const ETAPAS: Etapa[] = ["Nuevo", "Investigando", "Contactado", "Reunión", "Oportunidad", "Descartado"];

export const LEADS: Lead[] = [
  {
    id: "lead_1",
    empresa: "Reyca S.A.",
    web: "recambiosejesycajas.com",
    sector: "Industrial (Recambios)",
    zona: "Zona Sur",
    direccion: "Pol. Ind. La Cantueña, Fuenlabrada",
    coordenadas: { lat: 40.2911, lng: -3.8122 },
    score: 96,
    etapa: "Nuevo",
    señales: ["Exportación", "Urgente", "Maquinaria"],
    analisisIA: "Alta probabilidad de envíos urgentes internacionales. Distribuidor oficial detectado.", // This will be deprecated
    decision: {
      razon: "Fuerte señal de exportación B2B y recambios urgentes.",
      confianza: "Alta"
    },
    resumen: {
        que_hace: "Distribuidor de recambios para maquinaria industrial y vehículos pesados.",
        por_que_encaja: "El sector de recambios implica envíos urgentes y de alto valor, a menudo internacionales para mantener operativas las máquinas de sus clientes. Su web menciona explícitamente 'exportación'.",
        riesgos: "El peso medio del paquete podría ser alto. Hay que confirmar que entra en formato 'parcel' y no 'freight'."
    },
    icpFit: {
      madrid_operativo: true,
      internacional: true,
      parcel_fit: 'unknown',
      volumen_estimado: true,
      exclusiones_detectadas: false,
      gigante_obvio: false
    },
    evidencias: {
      stack_ecommerce: "Web propia (no e-commerce transaccional)",
      idiomas: ["ES"],
      shipping_page: false,
      returns_page: false,
      tracking: false,
      señales_almacen: true,
      partner_3pl: false
    },
    logistica: {
      volumen_estimado_tier: "50-100",
      tipo_cliente: "B2B",
      destino_probable: "UE y Latam",
      producto_probable: "Piezas y recambios de maquinaria",
      red_flags: "Posible sobrepeso en algunos envíos."
    },
    callPrep: {
      linkedin_empresa: "https://www.linkedin.com/company/reyca/",
      contacto_sugerido: "Jefe de Logística o Director de Operaciones",
      guion: "Hola, veo que sois un referente en recambios y mencionáis la exportación. Quería entender cómo gestionáis vuestros envíos urgentes internacionales para maquinaria, ya que es una de nuestras especialidades."
    }
  },
  {
    id: "lead_2",
    empresa: "Morrison Shoes",
    web: "morrisonshoes.com",
    sector: "Moda / Retail",
    zona: "Corredor del Henares",
    direccion: "Alcalá de Henares, Madrid",
    coordenadas: { lat: 40.4816, lng: -3.3644 },
    score: 92,
    etapa: "Oportunidad",
    señales: ["Shopify Plus", "Devoluciones UE", "Instagram Ads"],
    analisisIA: "E-commerce en expansión. Tráfico web alto desde Alemania y Francia.",
    decision: {
      razon: "E-commerce D2C con alto volumen y operativa internacional clara.",
      confianza: "Alta"
    },
    resumen: {
        que_hace: "Marca de zapatillas y moda urbana con venta directa al consumidor (D2C).",
        por_que_encaja: "Usa Shopify Plus, indicativo de alto volumen de pedidos. Tienen política de devoluciones para toda la UE y su web está en varios idiomas, confirmando su operativa internacional.",
        riesgos: "El sector moda es muy competitivo en precios de envío."
    },
    icpFit: {
      madrid_operativo: true,
      internacional: true,
      parcel_fit: true,
      volumen_estimado: true,
      exclusiones_detectadas: false,
      gigante_obvio: false
    },
    evidencias: {
      stack_ecommerce: "Shopify Plus",
      idiomas: ["ES", "EN", "FR", "DE", "IT"],
      shipping_page: true,
      returns_page: true,
      tracking: true,
      señales_almacen: false,
      partner_3pl: true
    },
    logistica: {
      volumen_estimado_tier: "100-300",
      tipo_cliente: "B2C",
      destino_probable: "UE",
      producto_probable: "Zapatillas, ropa, accesorios",
      red_flags: ""
    },
    callPrep: {
      linkedin_empresa: "https://www.linkedin.com/company/morrison-shoes/",
      contacto_sugerido: "E-commerce Manager o Head of Operations",
      guion: "Hola, soy de [tu empresa]. Vemos el gran crecimiento de Morrison y su expansión en Europa. Nos especializamos en optimizar la logística para marcas D2C como la vuestra. ¿Tenéis un momento para ver si podemos mejorar vuestros costes o tiempos de entrega internacionales?"
    }
  },
  {
    id: "lead_3",
    empresa: "Laboratorios Heber",
    web: "heberfarma.com",
    zona: "Corredor del Henares",
    direccion: "Alcalá de Henares, Madrid",
    coordenadas: { lat: 40.485, lng: -3.37 },
    score: 85,
    etapa: "Investigando",
    señales: ["B2B Internacional", "Producto Denso", "Ferias Internacionales"],
    analisisIA: "Fabricante con red de distribución propia. Ideal para servicio Standard.",
    decision: {
      razon: "Fabricante B2B con distribución internacional, pero volumen diario por confirmar.",
      confianza: "Media"
    },
    resumen: {
        que_hace: "Fabricante de productos de cosmética y farmacia que distribuye a profesionales y farmacias.",
        por_que_encaja: "Asisten a ferias internacionales y su web menciona distribuidores en varios países. El producto es ideal para paquetería estándar.",
        riesgos: "El modelo B2B puede implicar envíos más grandes y menos frecuentes (pallets) en lugar de 50+ paquetes diarios. Hay que confirmarlo."
    },
    icpFit: {
      madrid_operativo: true,
      internacional: true,
      parcel_fit: 'unknown',
      volumen_estimado: 'unknown',
      exclusiones_detectadas: false,
      gigante_obvio: false
    },
    evidencias: {
      stack_ecommerce: "No detectado",
      idiomas: ["ES", "EN"],
      shipping_page: false,
      returns_page: false,
      tracking: false,
      señales_almacen: true,
      partner_3pl: false
    },
    logistica: {
      volumen_estimado_tier: "unknown",
      tipo_cliente: "B2B",
      destino_probable: "UE y Latam",
      producto_probable: "Cosmética, productos farmacéuticos",
      red_flags: "Posible paletización."
    },
    callPrep: {
      linkedin_empresa: "https://www.linkedin.com/company/heber-farma/",
      contacto_sugerido: "Director de Exportación o Logística",
      guion: "Hola, veo que tenéis una fuerte presencia internacional con distribuidores. Quería saber cómo gestionáis la logística para abastecer a esa red, especialmente en envíos que no llegan a ser un pallet completo."
    }
  }
];

    
