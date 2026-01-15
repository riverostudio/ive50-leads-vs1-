import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

// This is a shared Genkit instance that can be used by all flows.
// It is initialized with the Google AI plugin.
export const ai = genkit({
  plugins: [
    googleAI({
        apiVersion: "v1beta",
    }),
  ],
});
