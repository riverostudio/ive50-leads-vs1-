
'use server';

/**
 * @fileOverview This file defines the Genkit flow for enriching lead data.
 * The AI will take basic company information and return a structured object
 * with detailed analysis for sales qualification.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { LeadSchema } from '@/lib/types';

// We only need a subset of the Lead schema for the input.
const EnrichLeadInputSchema = z.object({
  empresa: z.string().describe('The name of the company to investigate.'),
  web: z.string().describe("The company's website."),
  sector: z.string().optional().describe('The industry sector of the company.'),
});

export type EnrichLeadInput = z.infer<typeof EnrichLeadInputSchema>;

// The output should conform to the main Lead schema, but we can make some fields optional
// as the AI might not find everything. We select which fields the AI is responsible for.
const EnrichLeadOutputSchema = LeadSchema.pick({
    score: true,
    resumen: true,
    decision: true,
    icpFit: true,
    evidencias: true,
    logistica: true,
    callPrep: true,
    fuentes: true,
}).deepPartial();

export type EnrichLeadOutput = z.infer<typeof EnrichLeadOutputSchema>;

export async function enrichLeadData(input: EnrichLeadInput): Promise<EnrichLeadOutput> {
  return enrichLeadFlow(input);
}

const enrichLeadPrompt = ai.definePrompt({
  name: 'enrichLeadPrompt',
  input: { schema: EnrichLeadInputSchema },
  output: { schema: EnrichLeadOutputSchema },
  prompt: `You are an expert B2B sales analyst for a logistics company. Your task is to investigate a company and provide a structured analysis for the sales team.

  Company to Analyze:
  - Name: {{{empresa}}}
  - Website: {{{web}}}
  - Sector: {{{sector}}}

  Your Goal:
  Fill out the following data structure based on public web data. Be factual and infer when necessary, stating your confidence. For each piece of data, provide the source URL you used. Return JSON booleans true/false (without quotes). Use the string 'unknown' only when you cannot determine.

  CRITICAL REQUIREMENTS for a good lead:
  1.  Location: Must have an operational HQ in Madrid.
  2.  Logistics: Ships physical goods (parcels < 25kg), not just a service company.
  3.  Volume: Strong signals of shipping > 50 parcels/day internationally.
  4.  Exclusions: No dangerous goods, no fresh/cold-chain food.

  Analysis Structure to Complete:

  score (0-100): Your overall qualification score. High score = strong fit.
  
  decision:
  razon: Your single, most compelling reason why this is a good (or bad) lead.
  confianza: Your confidence in this assessment (Alta, Media, Baja).
  
  resumen:
  que_hace: What the company does, in one sentence.
  por_que_encaja: Why it fits our ideal customer profile.
  riesgos: Key risks or red flags (e.g., product type, low volume signals).

  icpFit (Ideal Customer Profile Checklist): For each item, return a boolean true/false or the string 'unknown'.
  madrid_operativo: Does it have a physical, operational HQ in Madrid? (true/false)
  internacional: Does it ship internationally? (true/false)
  parcel_fit: Are its products suitable for parcel shipping? (true/false)
  volumen_estimado: Do signals suggest >50 parcels/day? (true/false)

  evidencias:
  stack_ecommerce: E-commerce platform detected (Shopify, WooCommerce, etc.).

  logistica:
  volumen_estimado_tier: Your best estimate of daily shipments ('<50', '50-100', '100-300', '>300', 'unknown').
  tipo_cliente: B2B, B2C, or Mixto.
  destino_probable: Main destination countries/regions.
  producto_probable: Type of product shipped.
      
  callPrep (Sales Call Preparation):
  contacto_sugerido: The ideal job title to contact (e.g., 'Head of Logistics', 'E-commerce Manager').
  guion: A one-sentence, smart opening line for a sales call.
  
  fuentes: An array of sources you used for your analysis, including the data point, the source name, and the URL. For example: [{ "dato": "Stack Ecommerce", "nombre": "BuiltWith", "url": "https://builtwith.com/..."}].

  Return the analysis in a structured JSON format.
  `,
});


const enrichLeadFlow = ai.defineFlow(
  {
    name: 'enrichLeadFlow',
    inputSchema: EnrichLeadInputSchema,
    outputSchema: EnrichLeadOutputSchema,
  },
  async (input) => {
    const { output } = await enrichLeadPrompt(input);
    return output!;
  }
);
