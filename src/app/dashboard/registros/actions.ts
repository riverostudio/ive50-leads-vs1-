
'use server';

import { enrichLeadData, type EnrichLeadOutput } from '@/ai/flows/enrich-lead-data';

export async function enrichLead(input: {
    empresa: string;
    web: string;
    sector?: string;
    zona?: string;
}): Promise<{ data?: EnrichLeadOutput; error?: string }> {
    try {
        const enrichedData = await enrichLeadData({
            empresa: input.empresa,
            web: input.web,
            sector: input.sector || '',
            zona: input.zona || ''
        });
        return { data: enrichedData };

    } catch (error) {
        console.error('Error enriching lead:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred during AI analysis.';
        return { error: errorMessage };
    }
}

    