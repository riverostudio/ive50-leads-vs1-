
'use server';
import 'dotenv/config';

import { generateObject } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { z } from 'zod';
import { buildPhase6Prompt } from '../lib/prompts';
import { calculateDeterministicScore, combineScores } from '../lib/scoring';
import type { ICPProfile, WebAnalysis, Phase6Output, ICPScore } from '../lib/types';

const ScoringSchema = z.object({
    totalScore: z.number(),
    verdict: z.enum(['Cualificado', 'Dudoso', 'Descartado']),
    dimensions: z.object({
        sectorFit: z.object({ score: z.number(), reason: z.string() }),
        volumePotential: z.object({ score: z.number(), reason: z.string() }),
        digitalMaturity: z.object({ score: z.number(), reason: z.string() }),
        internationalFit: z.object({ score: z.number(), reason: z.string() }),
        accessibility: z.object({ score: z.number(), reason: z.string() }),
        growthPotential: z.object({ score: z.number(), reason: z.string() }),
    }),
    justification: z.string(),
    risks: z.array(z.string()),
    opportunities: z.array(z.string()),
});

async function scoreCandidate(analysis: WebAnalysis, icp: ICPProfile): Promise<ICPScore> {
    const deterScore = calculateDeterministicScore(analysis, icp);
    const prompt = buildPhase6Prompt(analysis.candidateId, analysis, icp);
    try {
        const google = createGoogleGenerativeAI({
            apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
        });
        const { object: aiScore } = await generateObject({
            model: google('models/gemini-2.5-pro'),
            schema: ScoringSchema,
            prompt,
            temperature: 0.15,
        });
        const finalScore = combineScores(deterScore.totalScore, aiScore.totalScore);
        let finalVerdict: 'Cualificado' | 'Dudoso' | 'Descartado';
        if (finalScore >= 65) finalVerdict = 'Cualificado';
        else if (finalScore >= 40) finalVerdict = 'Dudoso';
        else finalVerdict = 'Descartado';

        const finalDimensions = {
            sectorFit: { score: Math.round(deterScore.dimensions.sectorFit.score * 0.4 + aiScore.dimensions.sectorFit.score * 0.6), reason: aiScore.dimensions.sectorFit.reason },
            volumePotential: { score: Math.round(deterScore.dimensions.volumePotential.score * 0.4 + aiScore.dimensions.volumePotential.score * 0.6), reason: aiScore.dimensions.volumePotential.reason },
            digitalMaturity: { score: Math.round(deterScore.dimensions.digitalMaturity.score * 0.4 + aiScore.dimensions.digitalMaturity.score * 0.6), reason: aiScore.dimensions.digitalMaturity.reason },
            internationalFit: { score: Math.round(deterScore.dimensions.internationalFit.score * 0.4 + aiScore.dimensions.internationalFit.score * 0.6), reason: aiScore.dimensions.internationalFit.reason },
            accessibility: { score: Math.round(deterScore.dimensions.accessibility.score * 0.4 + aiScore.dimensions.accessibility.score * 0.6), reason: aiScore.dimensions.accessibility.reason },
            growthPotential: { score: Math.round(deterScore.dimensions.growthPotential.score * 0.4 + aiScore.dimensions.growthPotential.score * 0.6), reason: aiScore.dimensions.growthPotential.reason },
        };

        return {
            candidateId: analysis.candidateId, totalScore: finalScore, verdict: finalVerdict,
            dimensions: finalDimensions, justification: aiScore.justification,
            risks: aiScore.risks, opportunities: aiScore.opportunities,
        };
    } catch (error) {
        console.error(`[Phase6] Scoring error for ${analysis.candidateId}:`, error);
        return {
            candidateId: analysis.candidateId, totalScore: deterScore.totalScore, verdict: deterScore.verdict,
            dimensions: {
                sectorFit: { ...deterScore.dimensions.sectorFit, reason: 'Score basado en señales web' },
                volumePotential: { ...deterScore.dimensions.volumePotential, reason: 'Estimación por tamaño web' },
                digitalMaturity: { ...deterScore.dimensions.digitalMaturity, reason: 'Evaluación de presencia digital' },
                internationalFit: { ...deterScore.dimensions.internationalFit, reason: 'Señales de envío internacional' },
                accessibility: { ...deterScore.dimensions.accessibility, reason: 'Evaluación de canales de contacto' },
                growthPotential: { ...deterScore.dimensions.growthPotential, reason: 'Indicadores de crecimiento' },
            },
            justification: 'Score calculado por análisis determinista (sin respuesta de IA).',
            risks: [], opportunities: [],
        };
    }
}

export async function executePhase6(
    analyses: WebAnalysis[], icp: ICPProfile,
    onProgress?: (processed: number, total: number) => void
): Promise<Phase6Output> {
    const scores: ICPScore[] = [];
    const CONCURRENCY = 5;
    for (let i = 0; i < analyses.length; i += CONCURRENCY) {
        const batch = analyses.slice(i, i + CONCURRENCY);
        const results = await Promise.allSettled(batch.map(a => scoreCandidate(a, icp)));
        for (const result of results) {
            if (result.status === 'fulfilled') scores.push(result.value);
        }
        onProgress?.(Math.min(i + CONCURRENCY, analyses.length), analyses.length);
    }
    scores.sort((a, b) => b.totalScore - a.totalScore);
    const ranking = scores.map(s => s.candidateId);
    return { scores, ranking };
}
