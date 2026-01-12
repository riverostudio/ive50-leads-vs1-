
'use server';

import { enrichLeadData, type EnrichLeadOutput } from '@/ai/flows/enrich-lead-data';
import type { Lead } from '@/lib/types';

export async function enrichLead(lead: Lead): Promise<{ data?: EnrichLeadOutput; error?: string }> {
    try {
        const enrichedData = await enrichLeadData(lead);
        return { data: enrichedData };
    } catch (error) {
        console.error('Error enriching lead:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred during AI analysis.';
        return { error: errorMessage };
    }
}
