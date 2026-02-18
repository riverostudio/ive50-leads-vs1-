
'use server';

import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { buildPhase2Prompt } from '../lib/prompts';
import type { ICPProfile, Phase2Output } from '../lib/types';

const QueriesSchema = z.object({
    strategies: z.array(z.object({
        query: z.string(),
        source: z.enum(['google', 'google_maps', 'directory', 'linkedin', 'industry_db']),
        priority: z.number(),
        rationale: z.string(),
    })),
    exclusionKeywords: z.array(z.string()),
});

export async function executePhase2(icp: ICPProfile): Promise<Phase2Output> {
    const prompt = buildPhase2Prompt(icp);
    const { object } = await generateObject({
        model: google('gemini-1.5-pro-latest'),
        schema: QueriesSchema,
        prompt,
        temperature: 0.5,
    });
    const sortedStrategies = object.strategies.sort((a, b) => a.priority - b.priority);
    return {
        strategies: sortedStrategies,
        exclusionKeywords: object.exclusionKeywords,
    };
}
