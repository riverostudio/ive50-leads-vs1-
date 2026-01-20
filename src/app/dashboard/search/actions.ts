
'use server';

import { findSources } from '@/ai/flows/find-sources-flow';
import { findContact } from '@/ai/flows/find-contact-flow';
import type { FindSourcesInput, FindSourcesOutput, FindContactInput, FindContactOutput, CnaeAnalysisInput, CnaeAnalysisOutput } from '@/lib/types';
import { analyzeCnae } from '@/ai/flows/cnae-analysis-flow';

export async function getSourcesForCandidate(input: FindSourcesInput): Promise<{ data?: FindSourcesOutput; error?: string }> {
    try {
        const data = await findSources(input);
        return { data };
    } catch (e: any) {
        console.error("Failed to get sources for candidate:", e);
        return { error: e.message || "An unknown error occurred while fetching sources." };
    }
}

export async function getContactForCandidate(input: FindContactInput): Promise<{ data?: FindContactOutput; error?: string }> {
    try {
        const data = await findContact(input);
        return { data };
    } catch (e: any) {
        console.error("Failed to get contact for candidate:", e);
        return { error: e.message || "An unknown error occurred while fetching contact." };
    }
}

export async function getCnaeAnalysisForCandidate(input: CnaeAnalysisInput): Promise<{ data?: CnaeAnalysisOutput; error?: string }> {
    try {
        const data = await analyzeCnae(input);
        return { data };
    } catch (e: any) {
        console.error("Failed to get CNAE analysis for candidate:", e);
        return { error: e.message || "An unknown error occurred while fetching CNAE analysis." };
    }
}
