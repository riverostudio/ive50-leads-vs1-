'use server';

import { findSources } from '@/ai/flows/find-sources-flow';
import type { FindSourcesInput, FindSourcesOutput } from '@/lib/types';

export async function getSourcesForCandidate(input: FindSourcesInput): Promise<{ data?: FindSourcesOutput; error?: string }> {
    try {
        const data = await findSources(input);
        return { data };
    } catch (e: any) {
        console.error("Failed to get sources for candidate:", e);
        return { error: e.message || "An unknown error occurred while fetching sources." };
    }
}
