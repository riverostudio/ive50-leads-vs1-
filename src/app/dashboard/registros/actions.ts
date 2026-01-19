
'use server';

import { runLeadEnrichmentFlow as runEnrichmentFlow } from '@/ai/flows/enrich-lead-flow';

export async function runLeadEnrichment(leadId: string): Promise<{ data: string }> {
    // We are intentionally not wrapping this in a try/catch.
    // If runEnrichmentFlow throws an exception, the promise returned by this server action
    // will be rejected. The `useTaskManager` hook on the client-side is designed
    // to catch this rejection and correctly set the task's status to 'error'.
    // This provides a more robust error handling mechanism than returning a JSON object with an error key.
    await runEnrichmentFlow({ leadId });
    return { data: "Enrichment process triggered successfully." };
}
