
'use server';
import 'dotenv/config';

import { generateObject } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { z } from 'zod';
import { buildPhase8Prompt, buildSuggestionsPrompt } from '../lib/prompts';
import type { ICPProfile, WebAnalysis, ICPScore, Phase7Output, Phase8Output, OutreachBrief } from '../lib/types';

const OutreachSchema = z.object({
    actionPriority: z.number(),
    recommendedChannel: z.enum(['email', 'phone', 'linkedin', 'visit']),
    suggestedEmailSubject: z.string(),
    personalizedHook: z.string(),
    painPoints: z.array(z.string()),
    valueProposition: z.string(),
    bestTimeToContact: z.string(),
    internalNotes: z.string(),
});

const SuggestionsSchema = z.object({ reasoning: z.string(), queries: z.array(z.string()) });

async function generateOutreachBrief(
    candidateId: string, candidateName: string, analysis: WebAnalysis,
    score: ICPScore, enrichment: Phase7Output['enrichments'][0] | undefined
): Promise<OutreachBrief | null> {
    try {
        const google = createGoogleGenerativeAI({
            apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
        });
        const prompt = buildPhase8Prompt(candidateName, analysis,
            { totalScore: score.totalScore, verdict: score.verdict, justification: score.justification, opportunities: score.opportunities },
            enrichment?.contact ? { suggestedContact: enrichment.contact.suggestedContact || null } : null,
            enrichment?.cnae || null
        );
        const { object } = await generateObject({ model: google('models/gemini-2.5-pro'), schema: OutreachSchema, prompt, temperature: 0.4 });
        return { candidateId, ...object };
    } catch (error) {
        console.error(`[Phase8] Outreach brief error for ${candidateName}:`, error);
        return null;
    }
}

export async function executePhase8(
    qualifiedCandidateIds: string[], candidateNames: Map<string, string>,
    analyses: WebAnalysis[], scores: ICPScore[], enrichments: Phase7Output['enrichments'],
    icp: ICPProfile, totalDiscovered: number,
    onProgress?: (processed: number, total: number) => void
): Promise<Phase8Output> {
    const briefs: OutreachBrief[] = [];
    let processed = 0;
    const qualifiedScores = scores.filter(s => s.verdict === 'Cualificado');
    const CONCURRENCY = 4;
    for (let i = 0; i < qualifiedScores.length; i += CONCURRENCY) {
        const batch = qualifiedScores.slice(i, i + CONCURRENCY);
        const results = await Promise.allSettled(
            batch.map(score => {
                const analysis = analyses.find(a => a.candidateId === score.candidateId);
                const enrichment = enrichments.find(e => e.candidateId === score.candidateId);
                const name = candidateNames.get(score.candidateId) || 'Desconocido';
                if (!analysis) return Promise.resolve(null);
                return generateOutreachBrief(score.candidateId, name, analysis, score, enrichment);
            })
        );
        for (const result of results) {
            if (result.status === 'fulfilled' && result.value) briefs.push(result.value);
            processed++;
        }
        onProgress?.(Math.min(processed, qualifiedScores.length), qualifiedScores.length);
    }
    briefs.sort((a, b) => a.actionPriority - b.actionPriority);
    const totalQualified = scores.filter(s => s.verdict === 'Cualificado').length;
    const totalDoubtful = scores.filter(s => s.verdict === 'Dudoso').length;
    const executiveSummary = `Se analizaron ${totalDiscovered} empresas. De ellas, ${scores.length} pasaron el pre-filtrado. Tras el análisis web profundo y scoring multidimensional, se identificaron ${totalQualified} leads cualificados y ${totalDoubtful} dudosos. Se han generado ${briefs.length} briefs de acción personalizados.`;
    const nextSteps = [
        `📞 Contactar a los ${briefs.length} leads cualificados siguiendo el orden de prioridad`,
        totalDoubtful > 0 ? `🔍 Revisar manualmente los ${totalDoubtful} leads dudosos para decidir si merecen acción` : null,
        `🔄 Repetir la búsqueda con variaciones si se necesitan más leads`,
    ].filter(Boolean) as string[];
    return { briefs, executiveSummary, nextSteps };
}

export async function generateSearchSuggestions(
    originalQuery: string, icp: ICPProfile, totalFound: number, totalQualified: number
): Promise<{ reasoning: string; queries: string[] }> {
    try {
        const google = createGoogleGenerativeAI({
            apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
        });
        const prompt = buildSuggestionsPrompt(originalQuery, icp, totalFound, totalQualified);
        const { object } = await generateObject({ model: google('models/gemini-2.5-pro'), schema: SuggestionsSchema, prompt, temperature: 0.6 });
        return object;
    } catch (error) {
        console.error('[Phase8] Suggestions generation error:', error);
        return { reasoning: 'No se pudieron generar sugerencias automáticas.', queries: [] };
    }
}
