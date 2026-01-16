
'use server';

import { runLeadEnrichment as enrichLeadFlow } from '@/ai/flows/enrich-lead-flow';

export async function runLeadEnrichment(leadId: string): Promise<{ data?: string; error?: string }> {
    try {
        await enrichLeadFlow({ leadId });
        return { data: "Enrichment started successfully." };
    } catch (e: any) {
        return { error: e.message || "An unknown error occurred during enrichment." };
    }
}

    