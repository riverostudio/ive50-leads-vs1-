
'use server';
import { ai } from '@/ai/genkit';
import { z } from 'zod';

// --- Tool for Finding Companies (Now using Google Places API) ---

const findCompaniesOutputSchema = z.array(
  z.object({
    id: z.string(), // placeId
    name: z.string(),
    website: z.string().nullable(),
    address: z.string().nullable(),
    phone: z.string().nullable(),
    mapsUrl: z.string().nullable(),
    types: z.array(z.string()),
    businessStatus: z.string().nullable(),
    rating: z.number().nullable(),
    userRatingCount: z.number().nullable(),
  })
);

export const findCompaniesTool = ai.defineTool(
  {
    name: 'findCompanies',
    description: 'Finds a list of businesses based on a natural language query and a geographical region using Google Places API. Returns up to 15 results.',
    inputSchema: z.object({
      query: z.string().describe("The user's description of the ideal customer profile."),
      region: z.string().describe('The geographical region to search in, e.g., "Madrid".'),
      excludedIds: z.array(z.string()).optional().describe('An array of Google Place IDs to exclude from the search results.'),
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
    
    // Enrich query
    let enrichedQuery = input.query;
    if (!/e-?commerce|tienda|marca|fabricante|mayorista|distribuidor/i.test(enrichedQuery)) {
        enrichedQuery = `${input.query} (tienda, marca, e-commerce, fabricante, mayorista)`;
    }
    if (!/consultor|agencia|asesor/i.test(enrichedQuery)) {
        enrichedQuery = `${enrichedQuery} -consultoría -agencia -asesoría`;
    }

    const searchQuery = `${enrichedQuery} in ${input.region}`;
    const url = 'https://places.googleapis.com/v1/places:searchText';
    const fieldMask = 'places.id,places.displayName,places.websiteUri,places.formattedAddress,places.internationalPhoneNumber,places.googleMapsUri,places.types,places.businessStatus,places.rating,places.userRatingCount';

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': fieldMask,
        },
        body: JSON.stringify({
          textQuery: searchQuery,
          maxResultCount: 15,
          locationRestriction: {
            "rectangle": {
              "low": { "latitude": 40.0, "longitude": -4.6 },
              "high": { "latitude": 41.3, "longitude": -3.0 }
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

      if (!data.places || data.places.length === 0) {
        return [];
      }
      
      const socialMediaDomains = [
          'instagram.com', 'facebook.com', 'linkedin.com', 'twitter.com', 'tiktok.com',
          'youtube.com', 'x.com', 'linktr.ee', 'bit.ly', 'tinyurl.com'
      ];

      const mappedCandidates = data.places.map((place: any) => {
        let website = place.websiteUri || null;
        if (website) {
          try {
            const url = new URL(website);
            if (socialMediaDomains.some(domain => url.hostname.includes(domain))) {
              website = null; // Invalidate social media links
            } else {
              // Normalize URL to its Punycode version if it contains special characters.
              website = url.href;
            }
          } catch (e) {
            website = null; // Invalid URL
          }
        }

        return {
          id: place.id,
          name: place.displayName?.text,
          website: website,
          address: place.formattedAddress || null,
          phone: place.internationalPhoneNumber || null,
          mapsUrl: place.googleMapsUri || null,
          types: place.types || [],
          businessStatus: place.businessStatus || null,
          rating: place.rating || null,
          userRatingCount: place.userRatingCount || null,
        }
      }).filter((p: any) => p.name);

      const filteredCandidates = input.excludedIds
        ? mappedCandidates.filter((p: any) => !input.excludedIds!.includes(p.id))
        : mappedCandidates;
      
      const withWebsite = filteredCandidates.filter((p: any) => p.website);
      const withoutWebsite = filteredCandidates.filter((p: any) => !p.website);

      const finalCandidates = [...withWebsite, ...withoutWebsite];

      return findCompaniesOutputSchema.parse(finalCandidates);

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
    description: 'Fetches and extracts the clean text and raw HTML of a given website URL.',
    inputSchema: z.object({
      url: z.string().url().describe('The URL of the company website to scrape.'),
    }),
    outputSchema: z.object({
        textContent: z.string(),
        rawHtml: z.string(),
    }),
  },
  async ({ url }) => {
    try {
      const response = await fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
        },
        signal: AbortSignal.timeout(10000), // 10-second timeout
      });

      if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) {
        throw new Error(`Failed to fetch URL ${url}. Status: ${response.status}, Content-Type: ${response.headers.get('content-type')}`);
      }
      
      const html = await response.text();
      const textContent = stripHtml(html);
      
      return { textContent, rawHtml: html }; 

    } catch (error: any) {
        console.error(`[getCompanyWebsiteContentTool] Failed to fetch or process ${url}:`, error);
        return { textContent: `Error: Could not retrieve content from ${url}. Reason: ${error.message}`, rawHtml: '' };
    }
  }
);
