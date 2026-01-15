import 'dotenv/config';
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

// Esta es la instancia centralizada y compartida de Genkit.
// Se inicializa con el plugin de Google AI y la API Key desde las variables de entorno.
// Todo el proyecto debe importar esta instancia 'ai'.
export const ai = genkit({
  plugins: [
    googleAI({
        apiVersion: "v1beta",
    }),
  ],
});
