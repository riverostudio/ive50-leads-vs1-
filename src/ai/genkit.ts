import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

// Esta es la instancia centralizada y compartida de Genkit.
export const ai = genkit({
  plugins: [
    // Se inicializa el plugin con el modelo 'gemini-1.5-flash' como predeterminado.
    // Es rápido y coste-eficiente, ideal para prospección.
    googleAI('gemini-1.5-flash'),
  ],
});
