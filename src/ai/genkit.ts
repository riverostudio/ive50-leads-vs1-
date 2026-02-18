
import 'dotenv/config';
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

// Ensure GOOGLE_GENERATIVE_AI_API_KEY is loaded from .env
if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
  throw new Error("GOOGLE_GENERATIVE_AI_API_KEY is not defined in the environment variables. Please add it to your .env file.");
}

export const ai = genkit({
  plugins: [
    // The googleAI plugin automatically uses the GOOGLE_GENERATIVE_AI_API_KEY
    // environment variable.
    googleAI(),
  ],
  logLevel: 'debug',
  enableTracingAndMetrics: true,
});
