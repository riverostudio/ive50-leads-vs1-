'use server';
import { ai } from '@/ai/genkit';
import { z } from 'zod';

// --- Tool for Finding Companies (Now using Google Places API) ---

const findCompaniesOutputSchema = z.array(
  z.object({
    name: z.string(),
    website: z.string().url(),
    types: z.array(z.string()).optional(),
  })
);

export const findCompaniesTool = ai.defineTool(
  {
    name: 'findCompanies',
    description: 'Finds a list of companies based on a natural language query and a geographical region using Google Places API. Returns up to 5 results.',
    inputSchema: z.object({
      query: z.string().describe("The user\'s description of the ideal customer profile."),
      region: z.string().describe('The geographical region to search in, e.g., "Madrid".'),
    }),
    outputSchema: findCompaniesOutputSchema,
  },
  async (input) => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    if (!apiKey) {
      throw new Error('Google Maps API Key (NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) is not configured in the environment.');
    }
    if (apiKey === 'YOUR_GOOGLE_MAPS_API_KEY_HERE') {
        throw new Error('The Google Maps API Key is a placeholder. Please provide a real API key.');
    }


    const searchQuery = `${input.query} in ${input.region}`;
    const url = 'https://places.googleapis.com/v1/places:searchText';

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'places.displayName,places.websiteUri,places.types',
        },
        body: JSON.stringify({
          textQuery: searchQuery,
          maxResultCount: 5,
           locationBias: {
              "circle": {
                "center": {
                  "latitude": 40.416775,
                  "longitude": -3.703790
                },
                "radius": 50000.0
              }
           }
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('[findCompaniesTool] Places API Error:', errorData);
        throw new Error(`Google Places API request failed with status ${response.status}: ${errorData.error?.message || 'Unknown error'}`);
      }

      const data = await response.json();

      if (!data.places) {
        return [];
      }
      
      const results = data.places
        .filter((place: any) => place.websiteUri)
        .map((place: any) => ({
          name: place.displayName,
          website: place.websiteUri,
          types: place.types,
        }));

      return findCompaniesOutputSchema.parse(results);

    } catch (error: any) {
      console.error('[findCompaniesTool] Execution Error:', error);
      throw new Error(`Failed to execute company search using Places API: ${error.message}`);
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
