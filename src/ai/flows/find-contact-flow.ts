
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { FindContactInputSchema, type FindContactInput, FindContactOutputSchema, type FindContactOutput } from '@/lib/types';
import { getCompanyWebsiteContentTool } from '../tools/prospecting-tools';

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
    // 1. Broadly find potential phone numbers that look like Spanish ones.
    // This regex looks for sequences that might be Spanish numbers, including country code and various separators.
    const phoneRegex = /(?:(?:\+|00)34[\s.-]?)?(\s*[6-9](?:\s*\d\s*){8})/g;
    const potentialMatches = text.match(phoneRegex) || [];

    // 2. Normalize and validate each potential match.
    const validPhones = potentialMatches.map(phone => {
        // Remove all non-digit characters to get a clean sequence.
        let digits = phone.replace(/\D/g, '');
        // If it starts with the country code '34', remove it.
        if (digits.startsWith('34')) {
            digits = digits.substring(2);
        }
        return digits;
    }).filter(digits => 
        // 3. Final validation: Must be exactly 9 digits and start with a valid Spanish prefix.
        digits.length === 9 && /^[6789]/.test(digits)
    );
    
    // 4. Return only the unique, valid phone numbers.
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
      return { contacto_sugerido: undefined, razon: "No hay sitio web para analizar.", emails: [], telefonos: [] };
    }

    const websiteContent = await getCompanyWebsiteContentTool({ url: input.companyWebsite });
    if (websiteContent.rawHtml.length < 150 || websiteContent.textContent.startsWith('Error:')) {
      return { contacto_sugerido: undefined, razon: "No se pudo obtener contenido de la web.", emails: [], telefonos: [] };
    }

    // 1. Extract emails and phones with robust code-based methods.
    const emails = [...new Set(extractEmails(websiteContent.rawHtml))];
    const telefonos = extractSpanishPhones(websiteContent.rawHtml);

    // 2. Analyze with AI for a suggested role (on clean text).
    const result = await findContactPrompt({ websiteContent: websiteContent.textContent });
    const aiOutput = result.output;
    if (!aiOutput) {
      throw new Error('AI model did not return a valid contact suggestion.');
    }

    // 3. Combine results from both methods.
    return {
        ...aiOutput,
        emails,
        telefonos,
    };
  }
);

export async function findContact(input: FindContactInput): Promise<FindContactOutput> {
  return findContactFlow(input);
}
