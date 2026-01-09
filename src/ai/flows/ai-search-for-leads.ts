// This file is machine-generated - edit at your own risk.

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

const AiSearchForLeadsOutputSchema = z.object({
  analysis: z.string().describe('An analysis of potential leads based on the search query.'),
});
export type AiSearchForLeadsOutput = z.infer<typeof AiSearchForLeadsOutputSchema>;

export async function aiSearchForLeads(input: AiSearchForLeadsInput): Promise<AiSearchForLeadsOutput> {
  return aiSearchForLeadsFlow(input);
}

const aiSearchForLeadsPrompt = ai.definePrompt({
  name: 'aiSearchForLeadsPrompt',
  input: {schema: AiSearchForLeadsInputSchema},
  output: {schema: AiSearchForLeadsOutputSchema},
  prompt: `You are an AI assistant designed to analyze potential business leads based on a search query.

  Based on the following search query, scan the web and other data sources to identify potential leads that match the criteria.
  Return a detailed analysis of the potential leads, including their industry, location, and any other relevant information.

  Search Query: {{{query}}}`,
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
