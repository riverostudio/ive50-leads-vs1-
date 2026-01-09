'use server';

/**
 * @fileOverview This file defines a Genkit flow for AI-powered lead scoring.
 *
 * It includes:
 * - `aiLeadScoring`: A function to assign a score to a lead based on AI analysis.
 * - `AILeadScoringInput`: The input type for the `aiLeadScoring` function.
 * - `AILeadScoringOutput`: The output type for the `aiLeadScoring` function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AILeadScoringInputSchema = z.object({
  companyName: z.string().describe('The name of the company.'),
  companyWebsite: z.string().describe('The URL of the company website.'),
  companyDescription: z.string().describe('A description of the company and its activities.'),
  signals: z.array(z.string()).describe('A list of signals or keywords associated with the lead.'),
});

export type AILeadScoringInput = z.infer<typeof AILeadScoringInputSchema>;

const AILeadScoringOutputSchema = z.object({
  score: z.number().describe('A score from 0 to 100 representing the probability that the lead meets the ">50 international parcels/day" requirement.'),
  analysis: z.string().describe('A brief AI analysis of the lead, justifying the score based on the provided signals and business requirements.'),
});

export type AILeadScoringOutput = z.infer<typeof AILeadScoringOutputSchema>;

export async function aiLeadScoring(input: AILeadScoringInput): Promise<AILeadScoringOutput> {
  return aiLeadScoringFlow(input);
}

const aiLeadScoringPrompt = ai.definePrompt({
  name: 'aiLeadScoringPrompt',
  input: {schema: AILeadScoringInputSchema},
  output: {schema: AILeadScoringOutputSchema},
  prompt: `You are an AI-powered lead scoring system for a logistics company. Your goal is to score leads based on their likelihood of shipping at least 50 international parcels per day.

  **Lead Information:**
  - Company Name: {{{companyName}}}
  - Company Website: {{{companyWebsite}}}
  - Company Description: {{{companyDescription}}}
  - Detected Signals: {{{signals}}}

  **Scoring Logic:**
  - The score (0-100) must represent the **probability** that the company meets the critical requirement: **shipping ≥ 50 international parcels daily**.
  - A high score (90+) means there is strong evidence (e.g., 'Shopify Plus', 'International Checkout', 'Logistics Job Openings').
  - A medium score (70-89) means there are some positive signals, but they are not conclusive.
  - A low score (<70) means there is little to no evidence of high-volume international shipping.

  **Task:**
  1.  Analyze the provided information.
  2.  Assign a score from 0 to 100 based on the logic above.
  3.  Provide a concise analysis that **justifies the score**, referencing the specific signals and explaining how they relate to the shipping volume requirement.

  Output must be in JSON format.
  `,
});

const aiLeadScoringFlow = ai.defineFlow(
  {
    name: 'aiLeadScoringFlow',
    inputSchema: AILeadScoringInputSchema,
    outputSchema: AILeadScoringOutputSchema,
  },
  async input => {
    const {output} = await aiLeadScoringPrompt(input);
    return output!;
  }
);
