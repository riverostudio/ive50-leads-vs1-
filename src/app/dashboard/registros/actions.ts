
'use server';

import { runLeadEnrichment as runEnrichmentFlow } from '@/ai/flows/enrich-lead-flow';

export async function runLeadEnrichment(leadId: string): Promise<{ data?: string; error?: string }> {
    try {
        // The flow IS NOW AWAITED.
        // This makes the server action promise resolve only when the flow is complete,
        // allowing the TaskManager to track its progress.
        await runEnrichmentFlow({ leadId });
        return { data: "Enrichment process completed successfully." };
    } catch (e: any) {
        // This will catch errors from the flow itself.
        console.error("Failed to run enrichment flow:", e);
        return { error: e.message || "An unknown error occurred during the enrichment process." };
    }
}
