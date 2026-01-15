import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

// This is a simplified config for the Genkit developer UI.
// It does not need the full complexity of the main `genkit.ts` file.
export default genkit({
  plugins: [googleAI()],
  logLevel: 'debug',
  enableTracingAndMetrics: true,
});
