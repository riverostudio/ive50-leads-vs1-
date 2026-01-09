'use server';

/**
 * @fileOverview A lead data summarization AI agent.
 *
 * - summarizeLeadData - A function that handles the lead data summarization process.
 * - SummarizeLeadDataInput - The input type for the summarizeLeadData function.
 * - SummarizeLeadDataOutput - The return type for the summarizeLeadData function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeLeadDataInputSchema = z.object({
  empresa: z.string().describe('The name of the company.'),
  web: z.string().describe('The website of the company.'),
  zona: z.string().describe('The location of the company.'),
  sector: z.string().describe('The sector of the company.'),
  score: z.number().describe('The score of the company.'),
  señales: z.array(z.string()).describe('The signals detected for the company.'),
  analisisIA: z.string().describe('The AI analysis of the company.'),
});
export type SummarizeLeadDataInput = z.infer<typeof SummarizeLeadDataInputSchema>;

const SummarizeLeadDataOutputSchema = z.object({
  summary: z.string().describe('A summary of the lead data.'),
});
export type SummarizeLeadDataOutput = z.infer<typeof SummarizeLeadDataOutputSchema>;

export async function summarizeLeadData(input: SummarizeLeadDataInput): Promise<SummarizeLeadDataOutput> {
  return summarizeLeadDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeLeadDataPrompt',
  input: {schema: SummarizeLeadDataInputSchema},
  output: {schema: SummarizeLeadDataOutputSchema},
  prompt: `You are an AI assistant helping to summarize lead data.  Create a concise summary of the following lead:

Company: {{{empresa}}}
Website: {{{web}}}
Location: {{{zona}}}
Sector: {{{sector}}}
Hive Score: {{{score}}}
Signals: {{#each señales}}{{{this}}}{{#unless @last}}, {{/unless}}{{/each}}
AI Analysis: {{{analisisIA}}}

Summary:`,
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
