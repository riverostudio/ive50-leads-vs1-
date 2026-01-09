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
  score: z.number().describe('A score between 0 and 100 representing the lead quality.'),
  analysis: z.string().describe('A brief AI analysis of the lead and justification for the score.'),
});

export type AILeadScoringOutput = z.infer<typeof AILeadScoringOutputSchema>;

export async function aiLeadScoring(input: AILeadScoringInput): Promise<AILeadScoringOutput> {
  return aiLeadScoringFlow(input);
}

const aiLeadScoringPrompt = ai.definePrompt({
  name: 'aiLeadScoringPrompt',
  input: {schema: AILeadScoringInputSchema},
  output: {schema: AILeadScoringOutputSchema},
  prompt: `You are an AI-powered lead scoring system. Analyze the provided information about a lead and assign a score between 0 and 100, with 100 being the highest quality lead.

  Consider the following factors when assigning the score:
  - Company Name: {{{companyName}}}
  - Company Website: {{{companyWebsite}}}
  - Company Description: {{{companyDescription}}}
  - Signals: {{{signals}}}

  Provide a brief analysis explaining the score you assigned. Include specific reasons for the score based on the provided information.

  Ensure the score is a number between 0 and 100. The analysis should be concise and informative.

  Output should be in JSON format.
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
