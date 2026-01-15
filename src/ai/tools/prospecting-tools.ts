'use server';
import { ai } from '@/ai/genkit';
import { z } from 'zod';

// --- Tool for Finding Companies (Real Implementation) ---

const findCompaniesOutputSchema = z.array(
  z.object({
    name: z.string(),
    website: z.string().url(),
  })
);

export const findCompaniesTool = ai.defineTool(
  {
    name: 'findCompanies',
    description: 'Finds a list of companies based on a natural language query and a geographical region. Returns up to 10 results.',
    inputSchema: z.object({
      query: z.string().describe("The user\'s description of the ideal customer profile."),
      region: z.string().describe('The geographical region to search in, e.g., "Madrid", "Toda España".'),
    }),
    outputSchema: findCompaniesOutputSchema,
  },
  async (input) => {
    const apiKey = process.env.GOOGLE_SEARCH_API_KEY;
    const searchEngineId = process.env.GOOGLE_SEARCH_ENGINE_ID;

    if (!apiKey || !searchEngineId) {
      throw new Error('Google Search API Key or Search Engine ID is not configured in the environment.');
    }
    if (searchEngineId === 'YOUR_SEARCH_ENGINE_ID_HERE') {
        throw new Error('The Google Search Engine ID is a placeholder. Please provide a real ID.');
    }

    const searchQuery = `${input.query} in ${input.region}`;
    const url = `https://www.googleapis.com/customsearch/v1?key=${apiKey}&cx=${searchEngineId}&q=${encodeURIComponent(searchQuery)}&num=10`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        const errorData = await response.json();
        console.error('[findCompaniesTool] API Error:', errorData);
        throw new Error(`Google Search API request failed with status ${response.status}: ${errorData.error.message}`);
      }

      const data = await response.json();

      if (!data.items) {
        return [];
      }

      const results = data.items.map((item: any) => ({
        name: item.title,
        website: item.link,
      })).filter((item: { name: string; website: string; }) => {
        try {
          new URL(item.website);
          return true;
        } catch {
          return false;
        }
      });

      return findCompaniesOutputSchema.parse(results);

    } catch (error: any) {
      console.error('[findCompaniesTool] Execution Error:', error);
      // Re-throw the error to be caught by the main flow
      throw new Error(`Failed to execute company search: ${error.message}`);
    }
  }
);


// --- Tool for Fetching Website Content (Real Implementation) ---

// Basic HTML tag stripper using regex
const stripHtml = (html: string) => {
    // Remove script and style elements
    let text = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    text = text.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');
    // Remove HTML tags
    text = text.replace(/<[^>]+>/g, ' ');
    // Remove multiple spaces and newlines
    text = text.replace(/\s\s+/g, ' ').replace(/\n/g, ' ').trim();
    return text;
};

export const getCompanyWebsiteContentTool = ai.defineTool(
  {
    name: 'getCompanyWebsiteContent',
    description: 'Fetches and extracts the clean text content of a given website URL.',
    inputSchema: z.object({
      url: z.string().url().describe('The URL of the company website to scrape.'),
    }),
    outputSchema: z.string(),
  },
  async ({ url }) => {
    try {
      const response = await fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
        },
        signal: AbortSignal.timeout(5000), // 5-second timeout
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch URL ${url}. Status: ${response.status}`);
      }
      
      const html = await response.text();
      const textContent = stripHtml(html);
      
      // Return a substantial chunk of text for analysis
      return textContent.substring(0, 20000); 

    } catch (error: any) {
        console.error(`[getCompanyWebsiteContentTool] Failed to fetch or process ${url}:`, error);
        // Return a clear error message instead of throwing, so the flow can decide how to handle it.
        return `Error: Could not retrieve content from ${url}. Reason: ${error.message}`;
    }
  }
);
