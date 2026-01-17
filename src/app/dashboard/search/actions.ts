'use server';

import { findSources, type FindSourcesInput, type FindSourcesOutput } from '@/ai/flows/find-sources-flow';

export async function getSourcesForCandidate(input: FindSourcesInput): Promise<{ data?: FindSourcesOutput; error?: string }> {
    try {
        const data = await findSources(input);
        return { data };
    } catch (e: any) {
        console.error("Failed to get sources for candidate:", e);
        return { error: e.message || "An unknown error occurred while fetching sources." };
    }
}
