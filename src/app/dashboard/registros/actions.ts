
'use server';

import { runLeadEnrichment as enrichLeadFlow } from '@/ai/flows/enrich-lead-flow';

export async function runLeadEnrichment(leadId: string): Promise<{ data?: string; error?: string }> {
    try {
        // The flow is intentionally not awaited here.
        // This makes the client-side action return immediately, allowing the UI to stay responsive
        // while the flow runs in the background. The client will observe updates via Firestore listeners.
        enrichLeadFlow({ leadId });
        return { data: "Enrichment process started successfully in the background." };
    } catch (e: any) {
        // This will catch immediate errors if the flow itself can't be invoked.
        console.error("Failed to start enrichment flow:", e);
        return { error: e.message || "An unknown error occurred when trying to start the enrichment process." };
    }
}
