
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { FindContactInputSchema, type FindContactInput, FindContactOutputSchema, type FindContactOutput } from '@/lib/types';
import { getCompanyWebsiteContentTool } from '../tools/prospecting-tools';

const findKeyPages = (html: string, baseUrl: string): { contactUrl?: string; } => {
    const linkRegex = /<a\s+(?:[^>]*?\s+)?href=(["'])(.*?)\1[^>]*?>(.*?)<\/a>/gi;
    let match;
    const links = [];
    while ((match = linkRegex.exec(html)) !== null) {
        links.push({ href: match[2], text: match[3] });
    }

    const contactKeywords = ['contact', 'contacto', 'contacta', 'contactanos'];
    
    let contactUrl: string | undefined;

    for (const link of links) {
        const lowerLink = (link.href + link.text).toLowerCase();
        if (!contactUrl && contactKeywords.some(kw => lowerLink.includes(kw))) {
            try {
                contactUrl = new URL(link.href, baseUrl).href;
            } catch (e) { /* ignore invalid urls */ }
        }
        if (contactUrl) break;
    }
    
    return { contactUrl };
};

const findContactPrompt = ai.definePrompt({
  name: 'findContactPrompt',
  model: 'googleai/gemini-2.5-pro',
  input: { schema: z.object({ websiteContent: z.string() }) },
  output: { schema: FindContactOutputSchema.pick({ contacto_sugerido: true, razon: true }) },
  prompt: `Eres un asistente de investigación de ventas para una empresa de logística.
Tu tarea es analizar el contenido de una página web para identificar el mejor puesto de contacto para una venta de servicios logísticos.
Busca roles como "Director de Operaciones", "Jefe de Logística", "Supply Chain Manager", "Gerente de E-commerce", o similares.

Contenido Web:
"""
{{websiteContent}}
"""

Basado únicamente en el texto, sugiere el puesto más relevante para contactar y una breve razón.
Si no encuentras ninguna pista clara, deja los campos en blanco. No inventes información.
Devuelve un objeto JSON.`,
});

const extractEmails = (text: string): string[] => {
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    return text.match(emailRegex) || [];
}

const extractSpanishPhones = (text: string): string[] => {
    // This regex looks for sequences that might be Spanish numbers, including country code and various separators.
    const phoneRegex = /(?:(?:\+|00)34[\s.-]?)?(\s*[679](?:\s*\d\s*){8})\b/g;
    const potentialMatches = text.match(phoneRegex) || [];

    const validPhones = potentialMatches.map(phone => {
        // Remove all non-digit characters to get a clean sequence.
        let digits = phone.replace(/\D/g, '');
        // If it starts with the country code '34', remove it.
        if (digits.startsWith('34')) {
            digits = digits.substring(2);
        }
        return digits;
    }).filter(digits => 
        // Final validation: Must be exactly 9 digits and start with a valid Spanish mobile or landline prefix.
        digits.length === 9 && /^[679]/.test(digits)
    );
    
    // Return only the unique, valid phone numbers.
    return [...new Set(validPhones)];
}


const findContactFlow = ai.defineFlow(
  {
    name: 'findContactFlow',
    inputSchema: FindContactInputSchema,
    outputSchema: FindContactOutputSchema,
  },
  async (input) => {
    if (!input.companyWebsite) {
      return { emails: [], telefonos: [] };
    }

    // 1. Scrape Homepage
    const homepageResult = await getCompanyWebsiteContentTool({ url: input.companyWebsite });
    if (homepageResult.textContent.startsWith('Error:')) {
        return { razon: `No se pudo obtener contenido de ${input.companyWebsite}.`, emails: [], telefonos: [] };
    }

    let allEmails: { value: string; source: string }[] = [];
    let allPhones: { value: string; source: string }[] = [];
    let combinedTextContent = homepageResult.textContent;

    // Extract from Homepage
    allEmails.push(...extractEmails(homepageResult.rawHtml).map(value => ({ value, source: 'Homepage' })));
    allPhones.push(...extractSpanishPhones(homepageResult.rawHtml).map(value => ({ value, source: 'Homepage' })));

    // 2. Find and Scrape Contact Page
    const { contactUrl } = findKeyPages(homepageResult.rawHtml, input.companyWebsite);
    
    if (contactUrl) {
        const contactPageResult = await getCompanyWebsiteContentTool({ url: contactUrl });
        if (!contactPageResult.textContent.startsWith('Error:')) {
            combinedTextContent += `\n\n--- Contenido de la página de contacto ---\n\n${contactPageResult.textContent}`;
            
            // Extract from Contact Page
            allEmails.push(...extractEmails(contactPageResult.rawHtml).map(value => ({ value, source: 'Página de Contacto' })));
            allPhones.push(...extractSpanishPhones(contactPageResult.rawHtml).map(value => ({ value, source: 'Página de Contacto' })));
        }
    }


    // 3. Analyze with AI for a suggested role (on combined clean text).
    const result = await findContactPrompt({ websiteContent: combinedTextContent });
    const aiOutput = result.output;
    if (!aiOutput) {
      throw new Error('AI model did not return a valid contact suggestion.');
    }
    
    // 4. Deduplicate and combine results
    const uniqueEmails = Array.from(new Map(allEmails.map(e => [e.value, e])).values());
    const uniquePhones = Array.from(new Map(allPhones.map(p => [p.value, p])).values());

    return {
        ...aiOutput,
        emails: uniqueEmails,
        telefonos: uniquePhones,
    };
  }
);

export async function findContact(input: FindContactInput): Promise<FindContactOutput> {
  return findContactFlow(input);
}
