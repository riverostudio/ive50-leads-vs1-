
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { CnaeAnalysisInputSchema, CnaeAnalysisOutputSchema, type CnaeAnalysisInput, type CnaeAnalysisOutput } from '@/lib/types';


const cnaeAnalysisPrompt = ai.definePrompt({
  name: 'cnaeAnalysisPrompt',
  model: 'googleai/gemini-2.5-pro',
  input: { schema: CnaeAnalysisInputSchema },
  output: { schema: CnaeAnalysisOutputSchema },
  prompt: `Eres un analista de negocios experto en la clasificación de empresas españolas. Tu tarea es encontrar el código CNAE (Clasificación Nacional de Actividades Económicas) más probable para una empresa y explicar su relevancia.

DATOS DE LA EMPRESA:
- Nombre: {{companyName}}
- Web: {{companyWebsite}}

INSTRUCCIONES:
1.  Busca en internet para determinar el código CNAE 2009 más preciso para esta empresa. A menudo, los directorios de empresas (como eInforma, Axesor) lo mencionan.
2.  Devuelve el código numérico de 4 dígitos.
3.  Proporciona la descripción oficial completa para ese código.
4.  Escribe una breve conclusión sobre las implicaciones de este CNAE para una empresa de logística de paquetería (Hive50). Por ejemplo, si el CNAE es 4791 (Comercio por internet), es un indicador muy positivo. Si es 6201 (Programación), es menos relevante a menos que vendan un producto físico.
5.  Indica tu nivel de confianza (Alta, Media, Baja) en que el CNAE que has encontrado es el principal y correcto.

Devuelve un objeto JSON. No inventes un CNAE si no encuentras información fiable. Si no lo encuentras, puedes devolver un código genérico y confianza 'Baja'.`,
});

const cnaeAnalysisFlow = ai.defineFlow(
  {
    name: 'cnaeAnalysisFlow',
    inputSchema: CnaeAnalysisInputSchema,
    outputSchema: CnaeAnalysisOutputSchema,
  },
  async (input) => {
    const result = await cnaeAnalysisPrompt(input);
    const output = result.output;
    if (!output) {
      throw new Error('AI model did not return a valid CNAE analysis.');
    }
    return output;
  }
);

export async function analyzeCnae(input: CnaeAnalysisInput): Promise<CnaeAnalysisOutput> {
  return cnaeAnalysisFlow(input);
}
