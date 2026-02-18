
'use server';

import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { buildPhase1Prompt } from '../lib/prompts';
import type { Phase1Output, ICPProfile } from '../lib/types';

const ICPSchema = z.object({
    icp: z.object({
        sectors: z.array(z.string()),
        positiveSignals: z.array(z.string()),
        negativeSignals: z.array(z.string()),
        companySizeTarget: z.enum(['micro', 'small', 'medium', 'large', 'any']),
        businessModel: z.array(z.enum(['B2B', 'B2C', 'D2C', 'marketplace'])),
        geoRequirements: z.object({
            mustOperateIn: z.array(z.string()),
            preferredRegions: z.array(z.string()),
            internationalFocus: z.boolean(),
        }),
        productTypes: z.array(z.string()),
        opportunityUrgency: z.enum(['high', 'medium', 'low']),
        summary: z.string(),
    }),
    confidence: z.number(),
    clarifications: z.array(z.string()).optional(),
});

export async function executePhase1(userQuery: string): Promise<Phase1Output> {
    const prompt = buildPhase1Prompt(userQuery);
    const { object } = await generateObject({
        model: google('gemini-1.5-pro-latest'),
        schema: ICPSchema,
        prompt,
        temperature: 0.3,
    });
    return {
        icp: object.icp as ICPProfile,
        confidence: object.confidence,
        clarifications: object.clarifications,
    };
}
