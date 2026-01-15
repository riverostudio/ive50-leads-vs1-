'use server';

import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

// Esta es la instancia centralizada y compartida de Genkit.
export const ai = genkit({
  plugins: [
    // Se inicializa el plugin con el modelo 'gemini-2.5-pro' como predeterminado.
    // La sintaxis correcta es pasar el nombre del modelo como un string.
    googleAI('gemini-2.5-pro'),
  ],
});
