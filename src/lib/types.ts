export type Etapa = "Nuevo" | "Investigando" | "Contactado" | "Reunión" | "Oportunidad" | "Descartado";
export type Zona = "Corredor del Henares" | "Zona Sur" | "Madrid Centro" | "Norte";

export interface Lead {
  id: string;
  empresa: string;
  web: string;
  zona: Zona;
  sector: string;
  score: number; // 0-100
  etapa: Etapa;
  señales: string[];
  analisisIA: string;
  sincronizado: boolean;
  n8nActivo: boolean;
}
