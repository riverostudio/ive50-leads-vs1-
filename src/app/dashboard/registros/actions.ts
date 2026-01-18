
'use server';

import { runLeadEnrichment as runEnrichmentFlow } from '@/ai/flows/enrich-lead-flow';

export async function runLeadEnrichment(leadId: string): Promise<{ data?: string; error?: string }> {
    try {
        await runEnrichmentFlow({ leadId });
        return { data: "Enrichment process completed successfully." };
    } catch (e: any) {
        console.error("Failed to run enrichment flow:", e);
        return { error: e.message || "An unknown error occurred during the enrichment process." };
    }
}

    