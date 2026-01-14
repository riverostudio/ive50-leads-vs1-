import { config } from 'dotenv';
config();

import '@/ai/flows/summarize-lead-data.ts';
import '@/ai/flows/ai-lead-scoring.ts';
import '@/ai/flows/ai-search-for-leads.ts';
import '@/ai/flows/enrich-lead-flow.ts';
