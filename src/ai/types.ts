
import { z } from 'zod';
import { LeadSchema } from '@/lib/types';

// Esquema de entrada para el flujo de prospección
export const ProspectInputSchema = z.object({
  queryText: z.string().describe("La descripción en lenguaje natural del lead a buscar."),
  comunidadAutonoma: z.string().describe("La comunidad autónoma de España donde buscar. 'Toda España' para buscar a nivel nacional."),
});
export type ProspectInput = z.infer<typeof ProspectInputSchema>;


// Esquema para el análisis de un lead individual por parte de la IA
export const LeadAnalysisSchema = LeadSchema.omit({ enriquecidoEn: true, etapa: true, historial: true, proximaAccion: true, fuentes: true });


// Esquema para el reporte de diagnóstico
const ReportSchema = z.object({
  candidateCount: z.number().describe("Número de candidatos iniciales encontrados."),
  analyzedCount: z.number().describe("Número de candidatos que fueron analizados y pasaron los filtros."),
  rejectedLeads: z.array(z.object({
    companyName: z.string(),
    websiteUrl: z.string(),
    reason: z.string().describe("Motivo legible por humanos para el descarte."),
    details: z.string().optional().describe("Detalles técnicos o adicionales sobre el descarte."),
  })).describe("Lista de leads que fueron descartados durante el proceso."),
});


// Esquema de salida para el flujo de prospección, incluye los leads y el reporte
export const ProspectOutputSchema = z.object({
    leads: z.array(LeadSchema),
    report: ReportSchema,
});
export type ProspectOutput = z.infer<typeof ProspectOutputSchema>;


// Esquemas para searchCompaniesTool
export const SearchCompaniesInputSchema = z.object({
    queryText: z.string(),
    comunidadAutonoma: z.string(),
    limit: z.number(),
    existingDomains: z.array(z.string()),
});

export const SearchCompaniesOutputSchema = z.array(
    z.object({
        companyName: z.string(),
        websiteUrl: z.string(),
        snippet: z.string(),
    })
);

// Esquemas para getWebsiteContentTool
export const GetWebsiteContentInputSchema = z.object({
    websiteUrl: z.string(),
    maxUrls: z.number(),
});

export const GetWebsiteContentOutputSchema = z.array(z.object({
    id: z.string(),
    url: z.string(),
    title: z.string(),
    excerpt: z.string()
}));
