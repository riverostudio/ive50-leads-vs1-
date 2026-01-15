import 'server-only';
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

// Esta es la instancia centralizada y compartida de Genkit.
export const ai = genkit({
  plugins: [
    // Se inicializa el plugin de Google AI. No se especifica un modelo por defecto aquí
    // para permitir flexibilidad en los flujos.
    googleAI(),
  ],
});
