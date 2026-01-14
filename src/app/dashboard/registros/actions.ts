
'use server';

import type { Lead } from '@/lib/types';
import { enrichLeadData } from '@/ai/flows/enrich-lead-flow';


export async function enrichLead(lead: Lead): Promise<{ data?: any; error?: string }> {
    try {
        const enrichedData = await enrichLeadData(lead);
        return { data: enrichedData };
    } catch (error) {
        console.error('Error enriching lead:', error);
        
        let errorMessage = 'An unknown error occurred during AI analysis.';
        if (error instanceof Error) {
            errorMessage = error.message;
        }
        
        return { error: errorMessage };
    }
}
