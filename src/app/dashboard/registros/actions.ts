
'use server';

import type { Lead } from '@/lib/types';

// The enrichLeadData flow has been removed, so this function is no longer functional.
// It's kept for structural integrity but should not be used.
export async function enrichLead(lead: Lead): Promise<{ data?: any; error?: string }> {
    try {
        // This will fail as enrichLeadData is removed.
        // const enrichedData = await enrichLeadData(lead);
        // return { data: enrichedData };
        throw new Error("The 'enrichLeadData' flow has been removed and is no longer available.");
    } catch (error) {
        console.error('Error enriching lead:', error);
        
        let errorMessage = 'An unknown error occurred during AI analysis.';
        if (error instanceof Error) {
            errorMessage = error.message;
        }
        
        return { error: errorMessage };
    }
}
