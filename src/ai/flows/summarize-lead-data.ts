
'use server';

/**
 * @fileOverview A lead data summarization AI agent for creating detailed reports.
 *
 * - summarizeLeadData - A function that handles the lead data summarization process.
 * - SummarizeLeadDataInput - The input type for the summarizeLeadData function.
 * - SummarizeLeadDataOutput - The return type for the summarizeLeadData function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { LeadSchema } from '@/lib/types';

// The input for the summarizer is the entire Lead object.
// This is NOT exported because 'use server' files can only export async functions.
const SummarizeLeadDataInputSchema = LeadSchema;
export type SummarizeLeadDataInput = z.infer<typeof SummarizeLeadDataInputSchema>;

const SummarizeLeadDataOutputSchema = z.object({
  report: z.string().describe('A detailed report formatted in Markdown.'),
});
export type SummarizeLeadDataOutput = z.infer<typeof SummarizeLeadDataOutputSchema>;

export async function summarizeLeadData(input: SummarizeLeadDataInput): Promise<SummarizeLeadDataOutput> {
  return summarizeLeadDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeLeadDataPrompt',
  input: {schema: SummarizeLeadDataInputSchema},
  output: {schema: SummarizeLeadDataOutputSchema},
  prompt: `You are a Senior B2B Sales Analyst. Your task is to create a detailed, well-structured report about a potential lead for a sales executive named Álvaro.

  The report MUST be in Markdown format and have the following four sections:

  ### 1. Hallazgos Clave
  Summarize the most important information that WAS found. Focus on actionable intelligence.
  - What does the company do?
  - Why does it fit our profile? (International shipping, parcel-friendly products, etc.)
  - What is their estimated shipping volume?
  - Any strong positive signals found (e.g., specific e-commerce tech, logistics job openings).

  ### 2. Lagunas de Información
  Be transparent about what you COULD NOT find. This is crucial for building trust.
  - What key data points are missing? (e.g., "No se encontraron datos financieros detallados" or "El volumen exacto de envíos es una estimación, no un dato confirmado").
  - Are there any ambiguities or areas that require manual verification?

  ### 3. Fuentes Consultadas
  List the sources used to gather the information. This provides transparency and allows for manual verification.
  - For each source in the 'fuentes' array, list its name and URL.

  ### 4. Resumen para Decisión (Para Álvaro)
  Provide a final, concise recommendation.
  - Start with a clear "Veredicto:" (e.g., "Lead Prometedor", "Investigar Más", "Baja Prioridad").
  - Give a 2-3 sentence justification for your verdict.
  - Suggest a clear "Próximo Paso" (e.g., "Contactar con el Director de Logística para validar volumen" or "Descartar por no cumplir con el criterio de paquetería").

  LEAD DATA TO ANALYZE:
  - Empresa: {{{empresa}}}
  - Web: {{{web}}}
  - Score: {{{score}}}
  - Resumen IA: {{{resumen.por_que_encaja}}}
  - Checklist ICP:
    - Madrid Operativo: {{{icpFit.madrid_operativo}}}
    - Internacional: {{{icpFit.internacional}}}
    - Parcel Fit: {{{icpFit.parcel_fit}}}
    - Volumen Estimado >50/día: {{{icpFit.volumen_estimado}}}
  - Evidencias: {{{JSON.stringify evidencias}}}
  - Logística: {{{JSON.stringify logistica}}}
  - Fuentes: {{{JSON.stringify fuentes}}}

  Generate the report in Spanish.
  `,
});

const summarizeLeadDataFlow = ai.defineFlow(
  {
    name: 'summarizeLeadDataFlow',
    inputSchema: SummarizeLeadDataInputSchema,
    outputSchema: SummarizeLeadDataOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
