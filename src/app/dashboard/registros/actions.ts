
'use server';

import { runLeadEnrichmentFlow as runEnrichmentFlow } from '@/ai/flows/enrich-lead-flow';

export async function runLeadEnrichment(leadId: string): Promise<{ data?: string; error?: string; }> {
    try {
        const result = await runEnrichmentFlow({ leadId });
        
        // If the flow itself handled an error and returned it, we pass it on.
        if (result.error) {
            return { error: result.error };
        }
        
        // Otherwise, success.
        return { data: "Enrichment process triggered successfully." };
    } catch (e: any) {
        // This catches unhandled exceptions from the flow, ensuring we always return a structured error.
        return { error: e.message || "An unknown server error occurred in the action." };
    }
}
