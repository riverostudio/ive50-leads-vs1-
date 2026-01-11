
'use server';

/**
 * @fileOverview Implements an AI-powered lead search flow.
 *
 * - aiSearchForLeads - A function that takes a search query and returns an analysis of potential leads.
 * - AiSearchForLeadsInput - The input type for the aiSearchForLeads function.
 * - AiSearchForLeadsOutput - The return type for the aiSearchForLeads function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AiSearchForLeadsInputSchema = z.object({
  query: z.string().describe('The search query to use for finding leads (e.g., \'cosmetics companies in Getafe that export\').'),
});
export type AiSearchForLeadsInput = z.infer<typeof AiSearchForLeadsInputSchema>;

const LeadSchema = z.object({
  empresa: z.string().describe('Name of the company.'),
  web: z.string().describe('Company website.'),
  zona: z.string().describe('Inferred location within Community of Madrid.'),
  sector: z.string().describe('Detected business sector.'),
  analisisIA: z.string().describe('Brief analysis of why this is a good potential lead (main reason).'),
  señales: z.array(z.string()).describe('List of detected signals/evidence (max 3-4).'),
  score: z.number().optional().describe('A score from 0-100 indicating the lead potential.'),
});
// Type export is allowed
export type Lead = z.infer<typeof LeadSchema>;


const AiSearchForLeadsOutputSchema = z.object({
  leads: z.array(LeadSchema).describe('An array of potential leads found.'),
});
export type AiSearchForLeadsOutput = z.infer<typeof AiSearchForLeadsOutputSchema>;

export async function aiSearchForLeads(input: AiSearchForLeadsInput): Promise<AiSearchForLeadsOutput> {
  return aiSearchForLeadsFlow(input);
}

const aiSearchForLeadsPrompt = ai.definePrompt({
  name: 'aiSearchForLeadsPrompt',
  input: {schema: AiSearchForLeadsInputSchema},
  output: {schema: AiSearchForLeadsOutputSchema},
  prompt: `You are an AI assistant specialized in B2B prospecting for international parcel logistics (like UPS/DHL/FedEx). Your task is to find and validate companies based on a strict set of requirements.

  SEARCH QUERY: {{{query}}}

  **CRITICAL REQUIREMENTS (Your primary filter):**
  1.  **Location (Strict):** The company MUST have a physical operational headquarters, warehouse, or shipping center within the Community of Madrid, Spain. A commercial office is not enough.
  2.  **Logistic Activity:** The core business must involve moving physical goods (B2B or B2C).
  3.  **Minimum Volume (Critical Inference):** The company must ship at least 50 packages per day on a regular basis. Since this data is not public, you must detect signals that strongly correlate with this volume.
  4.  **International Destination:** They must ship outside of Spain (EU and/or non-EU).
  5.  **Parcel Format:** Shipments are primarily parcels (under 25kg), not systematic palletizing or freight (LTL/FTL).
  6.  **Merchandise Exclusions:** EXCLUDE companies dealing with: dangerous goods (DGR), cold chain/controlled temperature, fresh food, or heavy industrial cargo.
  7.  **"Obvious Giants" Exclusion:** EXCLUDE massive, saturated players like Amazon, El Corte Inglés, Zara, Zalando, etc.

  **SIGNALS TO DETECT (Evidence for the volume requirement):**
  -   **E-commerce Tech:** Presence of Shopify, Magento, WooCommerce, PrestaShop (especially higher-tier versions).
  -   **Internationalization:** Website available in English or other languages, international checkout options, mentions of EU/international returns or shipping policies.
  -   **Operational Signals:** Logistics-related job openings ('warehouse manager', 'fulfillment specialist'), partnerships with 3PL/fulfillment centers.

  Based on the search query, scan the web to identify companies that meet these criteria. For each lead, provide:
  - A potential score from 80-100.
  - A brief, one-sentence analysis justifying why it's a good fit.
  - A list of the 3-4 strongest signals you found.
  
  Return a structured list of potential leads.
  `,
});

const aiSearchForLeadsFlow = ai.defineFlow(
  {
    name: 'aiSearchForLeadsFlow',
    inputSchema: AiSearchForLeadsInputSchema,
    outputSchema: AiSearchForLeadsOutputSchema,
  },
  async input => {
    const {output} = await aiSearchForLeadsPrompt(input);
    return output!;
  }
);
