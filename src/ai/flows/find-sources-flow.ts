
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { FindSourcesInputSchema, type FindSourcesInput, FindSourcesOutputSchema, type FindSourcesOutput } from '@/lib/types';

const findSourcesPrompt = ai.definePrompt({
  name: 'findSourcesPrompt',
  model: 'googleai/gemini-2.5-pro',
  input: { schema: FindSourcesInputSchema },
  output: { schema: FindSourcesOutputSchema },
  prompt: `You are a business research assistant. Your task is to find key online sources for a company.
Given the company name and website, find the URLs for the following, if they exist:
- Official LinkedIn company profile
- "About Us" or "Who We Are" page
- "Contact Us" page
- "Careers" or "Jobs" page
- A recent news article or press release about the company

Company Name: {{companyName}}
Website: {{companyWebsite}}

Return a list of found sources as a JSON object. Only return URLs that you are confident belong to the specified company. Do not invent URLs. If you can't find a specific source, do not include it in the result.`,
});

const findSourcesFlow = ai.defineFlow(
  {
    name: 'findSourcesFlow',
    inputSchema: FindSourcesInputSchema,
    outputSchema: FindSourcesOutputSchema,
  },
  async (input) => {
    const result = await findSourcesPrompt(input);
    const output = result.output;
    if (!output) {
      throw new Error('AI model did not return valid sources.');
    }
    return output;
  }
);

export async function findSources(input: FindSourcesInput): Promise<FindSourcesOutput> {
  return findSourcesFlow(input);
}
