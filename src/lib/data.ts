import type { Lead, Etapa } from './types';

export const ETAPAS: Etapa[] = ["Nuevo", "Investigando", "Contactado", "Reunión", "Oportunidad"];

export const LEADS: Lead[] = [
  {
    id: "lead_1",
    empresa: "Reyca S.A.",
    web: "recambiosejesycajas.com",
    zona: "Zona Sur",
    sector: "Industrial",
    score: 96,
    etapa: "Nuevo",
    señales: ["Exportación", "Urgente", "Maquinaria"],
    analisisIA: "Alta probabilidad de envíos urgentes internacionales. Distribuidor oficial detectado.",
    sincronizado: false,
    n8nActivo: false
  },
  {
    id: "lead_2",
    empresa: "Morrison Shoes",
    web: "morrisonshoes.com",
    zona: "Corredor del Henares",
    sector: "Moda / Retail",
    score: 92,
    etapa: "Oportunidad",
    señales: ["Shopify Plus", "Devoluciones UE"],
    analisisIA: "E-commerce en expansión. Tráfico web alto desde Alemania y Francia.",
    sincronizado: true,
    n8nActivo: true
  },
  {
    id: "lead_3",
    empresa: "Laboratorios Heber",
    web: "heberfarma.com",
    zona: "Corredor del Henares",
    sector: "Cosmética",
    score: 85,
    etapa: "Investigando",
    señales: ["B2B Internacional", "Producto Denso"],
    analisisIA: "Fabricante con red de distribución propia. Ideal para servicio Standard.",
    sincronizado: false,
    n8nActivo: false
  },
  {
    id: "lead_4",
    empresa: "Kave Home",
    web: "kavehome.com",
    zona: "Norte",
    sector: "Mobiliario",
    score: 78,
    etapa: "Contactado",
    señales: ["Volumétrico", "Magento"],
    analisisIA: "Envíos voluminosos. Posible oportunidad en carga fraccionada.",
    sincronizado: true,
    n8nActivo: false
  },
  {
    id: "lead_5",
    empresa: "PowerPlanet",
    web: "powerplanetonline.com",
    zona: "Zona Sur",
    sector: "Electrónica",
    score: 89,
    etapa: "Nuevo",
    señales: ["Dropshipping", "PrestaShop"],
    analisisIA: "Alto volumen de paquetería pequeña. Competencia fuerte en precio.",
    sincronizado: false,
    n8nActivo: false
  }
];
