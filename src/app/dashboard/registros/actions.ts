
'use server';

import { runLeadEnrichmentFlow as runEnrichmentFlow } from '@/ai/flows/enrich-lead-flow';

export async function runLeadEnrichment(leadId: string): Promise<{ data?: string; error?: string; }> {
    try {
        const result = await runEnrichmentFlow({ leadId });
        
        // The flow now returns an error only for catastrophic failures.
        if (result.error) {
            return { error: result.error };
        }
        
        return { data: "Enrichment process finished." };
    } catch (e: any) {
        // This catches unhandled exceptions from the flow, ensuring we always return a structured error.
        return { error: e.message || "An unknown server error occurred in the action." };
    }
}
