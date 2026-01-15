'use server';
import 'dotenv/config';
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

// Esta es la instancia centralizada y compartida de Genkit.
export const ai = genkit({
  plugins: [
    // Se inicializa el plugin de Google AI, cargando explícitamente la API Key.
    googleAI({
        apiKey: process.env.GEMINI_API_KEY,
    }),
  ],
  // IMPORTANTE: Usamos el nombre completo que devuelve la API
  model: 'models/gemini-2.5-pro',
});