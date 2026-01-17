
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { FindContactInputSchema, type FindContactInput, FindContactOutputSchema, type FindContactOutput } from '@/lib/types';
import { getCompanyWebsiteContentTool } from '../tools/prospecting-tools';

const findContactPrompt = ai.definePrompt({
  name: 'findContactPrompt',
  model: 'googleai/gemini-2.5-pro',
  input: { schema: z.object({ websiteContent: z.string() }) },
  output: { schema: FindContactOutputSchema },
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

const findContactFlow = ai.defineFlow(
  {
    name: 'findContactFlow',
    inputSchema: FindContactInputSchema,
    outputSchema: FindContactOutputSchema,
  },
  async (input) => {
    if (!input.companyWebsite) {
      return { contacto_sugerido: undefined, razon: "No hay sitio web para analizar." };
    }

    const websiteContent = await getCompanyWebsiteContentTool({ url: input.companyWebsite });
    if (websiteContent.textContent.length < 150 || websiteContent.textContent.startsWith('Error:')) {
      return { contacto_sugerido: undefined, razon: "No se pudo obtener contenido de la web." };
    }

    const result = await findContactPrompt({ websiteContent: websiteContent.textContent });
    const output = result.output;
    if (!output) {
      throw new Error('AI model did not return a valid contact suggestion.');
    }
    return output;
  }
);

export async function findContact(input: FindContactInput): Promise<FindContactOutput> {
  return findContactFlow(input);
}
