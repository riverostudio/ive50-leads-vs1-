// This file is for local development and testing of Genkit flows.
// It is not included in the production build.
import 'dotenv/config'; // Carga las variables de entorno desde .env

import { genkit } from "genkit";
import { googleAI } from "@genkit-ai/google-genai";

// Import your flows here
import { prospectLeadsFlow } from "./flows/prospect-flow";
import * as tools from './tools/prospecting-tools';


export default genkit({
    plugins: [
        googleAI({
            apiVersion: "v1beta",
        }),
    ],
    flows: [prospectLeadsFlow],
    tools: Object.values(tools),
    logLevel: "debug",
    enableTracingAndMetrics: true,
});
