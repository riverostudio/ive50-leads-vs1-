
'use server';
import 'dotenv/config';

import { generateObject } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { z } from 'zod';
import { buildPhase4Prompt } from '../lib/prompts';
import { applyDeterministicPreFilter } from '../lib/scoring';
import type { ICPProfile, RawCandidate, Phase4Output, PreFilterResult } from '../lib/types';

const BatchFilterSchema = z.object({
    results: z.array(z.object({
        id: z.string(),
        passed: z.boolean(),
        reason: z.string(),
    })),
});

const BATCH_SIZE = 8;

async function preFilterBatch(
    batch: RawCandidate[],
    icp: ICPProfile,
    exclusionKeywords: string[]
): Promise<PreFilterResult[]> {
    const google = createGoogleGenerativeAI({
        apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    });
    const prompt = buildPhase4Prompt(
        batch.map(c => ({ id: c.id, name: c.name, types: c.types, website: c.website, address: c.address })),
        icp, exclusionKeywords
    );
    try {
        const { object } = await generateObject({
            model: google('models/gemini-2.5-pro'),
            schema: BatchFilterSchema,
            prompt,
            temperature: 0.1,
        });
        return object.results.map(result => {
            const candidate = batch.find(c => c.id === result.id);
            return {
                candidateId: result.id,
                candidateName: candidate?.name || 'Desconocido',
                passed: result.passed,
                checks: {
                    websiteAlive: null,
                    notInstitutional: result.passed,
                    notIrrelevantService: result.passed,
                    sectorMatch: result.passed,
                    notBlacklisted: result.passed,
                    hasMinimumSignals: result.passed,
                },
                rejectReason: result.passed ? undefined : result.reason,
            };
        });
    } catch (error) {
        console.error('[Phase4] AI batch filter error:', error);
        return batch.map(c => ({
            candidateId: c.id,
            candidateName: c.name,
            passed: true,
            checks: {
                websiteAlive: null, notInstitutional: true, notIrrelevantService: true,
                sectorMatch: true, notBlacklisted: true, hasMinimumSignals: true,
            },
        }));
    }
}

export async function executePhase4(
    candidates: RawCandidate[],
    icp: ICPProfile,
    exclusionKeywords: string[]
): Promise<Phase4Output> {
    const allResults: PreFilterResult[] = [];
    const passed: RawCandidate[] = [];
    const rejected: PreFilterResult[] = [];

    // Paso 1: Filtrado determinista (instantáneo, sin tokens)
    const afterDeterministic: RawCandidate[] = [];
    for (const candidate of candidates) {
        const deterResult = applyDeterministicPreFilter(candidate, exclusionKeywords);
        if (deterResult.passed) {
            afterDeterministic.push(candidate);
        } else {
            rejected.push({
                candidateId: candidate.id,
                candidateName: candidate.name,
                passed: false,
                checks: {
                    websiteAlive: null,
                    notInstitutional: !deterResult.reason?.includes('Institución'),
                    notIrrelevantService: !deterResult.reason?.includes('envíos'),
                    sectorMatch: true,
                    notBlacklisted: !deterResult.reason?.includes('exclusión'),
                    hasMinimumSignals: true,
                },
                rejectReason: deterResult.reason,
                rejectDetails: `Descartado por filtro determinista: \${deterResult.reason}`,
            });
        }
    }

    // Paso 2: Filtrado IA por batches
    const batches: RawCandidate[][] = [];
    for (let i = 0; i < afterDeterministic.length; i += BATCH_SIZE) {
        batches.push(afterDeterministic.slice(i, i + BATCH_SIZE));
    }
    const MAX_PARALLEL = 3;
    for (let i = 0; i < batches.length; i += MAX_PARALLEL) {
        const batchGroup = batches.slice(i, i + MAX_PARALLEL);
        const batchResults = await Promise.all(
            batchGroup.map(batch => preFilterBatch(batch, icp, exclusionKeywords))
        );
        for (const batchResult of batchResults) {
            for (const result of batchResult) {
                allResults.push(result);
                if (result.passed) {
                    const candidate = afterDeterministic.find(c => c.id === result.candidateId);
                    if (candidate) passed.push(candidate);
                } else {
                    rejected.push(result);
                }
            }
        }
    }

    const byReason: Record<string, number> = {};
    for (const r of rejected) {
        const reason = r.rejectReason || 'Otros';
        byReason[reason] = (byReason[reason] || 0) + 1;
    }
    return { passed, rejected, stats: { total: candidates.length, passed: passed.length, rejected: rejected.length, byReason } };
}
