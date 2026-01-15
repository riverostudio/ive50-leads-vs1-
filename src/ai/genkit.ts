import 'server-only';
import 'dotenv/config'; // Make sure .env is loaded
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

export const ai = genkit({
  plugins: [
    googleAI({
      apiKey: process.env.GEMINI_API_KEY,
    }),
  ],
  // Use the full model name as validated by the user's curl command.
  model: 'models/gemini-2.5-pro',
  logLevel: 'debug',
  enableTracingAndMetrics: true,
});
