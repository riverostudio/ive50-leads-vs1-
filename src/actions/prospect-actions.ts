
'use server';

import { v4 as uuidv4 } from 'uuid';
import { executePhase1 } from '../phases/phase-1-intent';
import { executePhase2 } from '../phases/phase-2-queries';
import { executePhase3 } from '../phases/phase-3-discovery';
import { executePhase4 } from '../phases/phase-4-prefilter';
import { executePhase5 } from '../phases/phase-5-analysis';
import { executePhase6 } from '../phases/phase-6-scoring';
import { executePhase7 } from '../phases/phase-7-enrich';
import { executePhase8, generateSearchSuggestions } from '../phases/phase-8-compile';
import type { ProspectPipelineState, EnrichedCandidate, ProspectReport, PhaseStatus } from '../lib/types';

export type PipelineEvent =
    | { type: 'phase_start'; phase: number; name: string }
    | { type: 'phase_progress'; phase: number; progress: number; detail?: string }
    | { type: 'phase_complete'; phase: number; summary: string; data?: any }
    | { type: 'phase_error'; phase: number; error: string }
    | { type: 'candidate_discovered'; count: number }
    | { type: 'candidate_analyzed'; candidateId: string; name: string; score: number; verdict: string }
    | { type: 'pipeline_complete'; result: PipelineResult }
    | { type: 'pipeline_error'; error: string };

export interface PipelineResult {
    runId: string;
    candidates: EnrichedCandidate[];
    report: ProspectReport;
    suggestions?: { reasoning: string; queries: string[] };
}

export async function runProspectPipeline(
    query: string,
    region: string = 'Madrid',
    onEvent?: (event: PipelineEvent) => void
): Promise<PipelineResult> {
    const runId = uuidv4();
    const startTime = Date.now();

    const emit = (event: PipelineEvent) => {
        console.log(`[Pipeline ${runId}]`, JSON.stringify(event));
        onEvent?.(event);
    };

    try {
        // FASE 1
        emit({ type: 'phase_start', phase: 1, name: 'Comprensión de Intención' });
        const phase1Result = await executePhase1(query);
        emit({ type: 'phase_complete', phase: 1, summary: `ICP creado: ${phase1Result.icp.summary} (Confianza: ${Math.round(phase1Result.confidence * 100)}%)` });
        if (phase1Result.confidence < 0.5 && phase1Result.clarifications?.length) {
            emit({ type: 'phase_progress', phase: 1, progress: 100, detail: `⚠️ Query ambigua. Sugerencias: ${phase1Result.clarifications.join('; ')}` });
        }
        const icp = phase1Result.icp;

        // FASE 2
        emit({ type: 'phase_start', phase: 2, name: 'Generación de Queries' });
        const phase2Result = await executePhase2(icp);
        emit({ type: 'phase_complete', phase: 2, summary: `${phase2Result.strategies.length} queries generadas | ${phase2Result.exclusionKeywords.length} exclusiones` });

        // FASE 3
        emit({ type: 'phase_start', phase: 3, name: 'Descubrimiento Multi-Fuente' });
        const phase3Result = await executePhase3(phase2Result.strategies, region);
        emit({ type: 'candidate_discovered', count: phase3Result.candidates.length });
        emit({ type: 'phase_complete', phase: 3, summary: `${phase3Result.candidates.length} candidatos encontrados (${phase3Result.totalBeforeDedup} antes de dedup) | ${phase3Result.sourcesQueried.filter(s => s.status === 'success').length} fuentes consultadas` });

        if (phase3Result.candidates.length === 0) {
            const suggestions = await generateSearchSuggestions(query, icp, 0, 0);
            return { runId, candidates: [], report: { totalDiscovered: 0, totalAfterPreFilter: 0, totalAnalyzed: 0, totalQualified: 0, totalDoubtful: 0, totalRejected: 0, rejectedDetails: [], executionTimeMs: Date.now() - startTime, estimatedTokens: 500, suggestions } };
        }

        // FASE 4
        emit({ type: 'phase_start', phase: 4, name: 'Pre-Filtrado Inteligente' });
        const phase4Result = await executePhase4(phase3Result.candidates, icp, phase2Result.exclusionKeywords);
        emit({ type: 'phase_complete', phase: 4, summary: `${phase4Result.stats.passed} pasaron | ${phase4Result.stats.rejected} descartados` });

        if (phase4Result.passed.length === 0) {
            const suggestions = await generateSearchSuggestions(query, icp, phase3Result.candidates.length, 0);
            return { runId, candidates: [], report: { totalDiscovered: phase3Result.candidates.length, totalAfterPreFilter: 0, totalAnalyzed: 0, totalQualified: 0, totalDoubtful: 0, totalRejected: phase4Result.stats.rejected, rejectedDetails: phase4Result.rejected, executionTimeMs: Date.now() - startTime, estimatedTokens: 1000, suggestions } };
        }

        // FASE 5
        emit({ type: 'phase_start', phase: 5, name: 'Análisis Web Profundo' });
        const phase5Result = await executePhase5(phase4Result.passed, icp, (processed, total) => {
            emit({ type: 'phase_progress', phase: 5, progress: Math.round((processed / total) * 100), detail: `Analizando web ${processed}/${total}` });
        });
        emit({ type: 'phase_complete', phase: 5, summary: `${phase5Result.analyses.length} webs analizadas | ${phase5Result.errors.length} errores` });

        if (phase5Result.analyses.length === 0) {
            return { runId, candidates: [], report: { totalDiscovered: phase3Result.candidates.length, totalAfterPreFilter: phase4Result.stats.passed, totalAnalyzed: 0, totalQualified: 0, totalDoubtful: 0, totalRejected: phase4Result.stats.rejected + phase5Result.errors.length, rejectedDetails: phase4Result.rejected, executionTimeMs: Date.now() - startTime, estimatedTokens: 2000 } };
        }

        // FASE 6
        emit({ type: 'phase_start', phase: 6, name: 'Scoring Multidimensional' });
        const phase6Result = await executePhase6(phase5Result.analyses, icp, (processed, total) => {
            emit({ type: 'phase_progress', phase: 6, progress: Math.round((processed / total) * 100) });
        });
        for (const score of phase6Result.scores) {
            const candidate = phase4Result.passed.find(c => c.id === score.candidateId);
            emit({ type: 'candidate_analyzed', candidateId: score.candidateId, name: candidate?.name || 'Desconocido', score: score.totalScore, verdict: score.verdict });
        }
        emit({ type: 'phase_complete', phase: 6, summary: `${phase6Result.scores.filter(s => s.verdict === 'Cualificado').length} cualificados | ${phase6Result.scores.filter(s => s.verdict === 'Dudoso').length} dudosos | ${phase6Result.scores.filter(s => s.verdict === 'Descartado').length} descartados` });

        // FASE 7
        emit({ type: 'phase_start', phase: 7, name: 'Enriquecimiento Automático' });
        const phase7Result = await executePhase7(phase4Result.passed, phase5Result.analyses, phase6Result.scores, (processed, total) => {
            emit({ type: 'phase_progress', phase: 7, progress: Math.round((processed / total) * 100), detail: `Enriqueciendo ${processed}/${total} leads` });
        });
        emit({ type: 'phase_complete', phase: 7, summary: `${phase7Result.enrichments.length} leads enriquecidos con contacto, CNAE e intel competitiva` });

        // FASE 8
        emit({ type: 'phase_start', phase: 8, name: 'Compilación y Outreach' });
        const qualifiedIds = phase6Result.scores.filter(s => s.verdict === 'Cualificado').map(s => s.candidateId);
        const candidateNames = new Map(phase4Result.passed.map(c => [c.id, c.name]));
        const phase8Result = await executePhase8(qualifiedIds, candidateNames, phase5Result.analyses, phase6Result.scores, phase7Result.enrichments, icp, phase3Result.candidates.length, (processed, total) => {
            emit({ type: 'phase_progress', phase: 8, progress: Math.round((processed / total) * 100) });
        });
        emit({ type: 'phase_complete', phase: 8, summary: `${phase8Result.briefs.length} briefs de outreach generados` });

        // COMBINAR RESULTADOS FINALES
        const finalCandidates: EnrichedCandidate[] = phase6Result.scores
            .filter(score => score.verdict !== 'Descartado')
            .map(score => {
                const rawCandidate = phase4Result.passed.find(c => c.id === score.candidateId)!;
                const analysis = phase5Result.analyses.find(a => a.candidateId === score.candidateId)!;
                const enrichment = phase7Result.enrichments.find(e => e.candidateId === score.candidateId);
                const brief = phase8Result.briefs.find(b => b.candidateId === score.candidateId);
                return {
                    id: score.candidateId, name: rawCandidate.name, website: rawCandidate.website,
                    address: rawCandidate.address, phone: rawCandidate.phone, types: rawCandidate.types,
                    discoverySource: rawCandidate.discoverySource, webAnalysis: analysis, icpScore: score,
                    contact: enrichment?.contact || null, cnae: enrichment?.cnae || null,
                    competitiveIntel: enrichment?.competitive || null, outreachBrief: brief || null,
                };
            })
            .sort((a, b) => b.icpScore.totalScore - a.icpScore.totalScore);

        const totalQualified = phase6Result.scores.filter(s => s.verdict === 'Cualificado').length;
        let suggestions: { reasoning: string; queries: string[] } | undefined;
        if (totalQualified < 3) {
            suggestions = await generateSearchSuggestions(query, icp, phase3Result.candidates.length, totalQualified);
        }

        const report: ProspectReport = {
            totalDiscovered: phase3Result.candidates.length,
            totalAfterPreFilter: phase4Result.stats.passed,
            totalAnalyzed: phase5Result.analyses.length,
            totalQualified,
            totalDoubtful: phase6Result.scores.filter(s => s.verdict === 'Dudoso').length,
            totalRejected: phase4Result.stats.rejected + phase6Result.scores.filter(s => s.verdict === 'Descartado').length,
            rejectedDetails: phase4Result.rejected,
            executionTimeMs: Date.now() - startTime,
            estimatedTokens: estimateTokenUsage(phase4Result.passed.length, phase5Result.analyses.length, phase7Result.enrichments.length, phase8Result.briefs.length),
            suggestions,
        };

        const result: PipelineResult = { runId, candidates: finalCandidates, report, suggestions };
        emit({ type: 'pipeline_complete', result });
        return result;
    } catch (error: any) {
        emit({ type: 'pipeline_error', error: error.message || 'Error desconocido' });
        throw error;
    }
}

function estimateTokenUsage(preFilterCount: number, analyzeCount: number, enrichCount: number, briefCount: number): number {
    const phase1 = 400; const phase2 = 300;
    const phase4 = Math.ceil(preFilterCount / 8) * 150;
    const phase5 = analyzeCount * 500; const phase6 = analyzeCount * 300;
    const phase7 = enrichCount * 600; const phase8 = briefCount * 400;
    return phase1 + phase2 + phase4 + phase5 + phase6 + phase7 + phase8;
}
