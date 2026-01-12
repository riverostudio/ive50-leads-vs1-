
'use server';

import { enrichLeadData, type EnrichLeadOutput } from '@/ai/flows/enrich-lead-data';
import type { Lead } from '@/lib/types';

export async function enrichLead(lead: Lead): Promise<{ data?: EnrichLeadOutput; error?: string }> {
    try {
        const enrichedData = await enrichLeadData(lead);
        return { data: enrichedData };
    } catch (error) {
        console.error('Error enriching lead:', error);
        
        let errorMessage = 'An unknown error occurred during AI analysis.';
        if (error instanceof Error) {
            // Check if the error message is a Zod validation error
            if (error.message.includes('invalid_type') || error.message.includes('required')) {
                 errorMessage = `Zod validation failed: ${error.message}`;
            } else {
                 errorMessage = error.message;
            }
        }
        
        return { error: errorMessage };
    }
}

    