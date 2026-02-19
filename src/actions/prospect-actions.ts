
'use server';
import 'dotenv/config';

import { v4 as uuidv4 } from 'uuid';
import { executePhase1 } from '../phases/phase-1-intent';
import { executePhase2 } from '../phases/phase-2-queries';
import { executePhase3 } from '../phases/phase-3-discovery';
import { executePhase4 } from '../phases/phase-4-prefilter';
import { executePhase5 } from '../phases/phase-5-analysis';
import { executePhase6 } from '../phases/phase-6-scoring';
import { executePhase7 } from '../phases/phase-7-enrich';
import { executePhase8, generateSearchSuggestions } from '../phases/phase-8-compile';
import type { EnrichedCandidate, ProspectReport } from '../lib/types';
import { generateObject } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { z } from 'zod';


// ─── Tipos de eventos que viajan por el stream ──────────────────
export type PipelineEvent =
    | { type: 'phase_start'; phase: number; name: string }
    | { type: 'phase_progress'; phase: number; progress: number; detail?: string }
    | { type: 'phase_complete'; phase: number; summary: string }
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

const RefineQuerySchema = z.object({
    evolvedQuery: z.string().describe("La nueva y mejorada consulta de búsqueda para Google Places, en español."),
    reasoning: z.string().describe("Una breve explicación en español de por qué se ha modificado la consulta.")
});

// ─── Pipeline principal con ReadableStream ──────────────────────
// En vez de recibir un callback (prohibido), devolvemos un stream
// que el cliente puede leer en tiempo real.
export async function runProspectPipeline(
    query: string,
    region: string = 'Madrid',
    previousCandidates: EnrichedCandidate[] = []
): Promise<ReadableStream<string>> {

    let effectiveQuery = query;

    if (previousCandidates.length > 0) {
        const goodExamples = previousCandidates.filter(c => c.icpScore.verdict === 'Cualificado' || c.icpScore.verdict === 'Dudoso').map(c => ({ name: c.name, types: c.types || [] }));
        const badExamples = previousCandidates.filter(c => c.icpScore.verdict === 'Descartado').map(c => ({ name: c.name, types: c.types || [] }));

        if (goodExamples.length > 0) {
            try {
                const google = createGoogleGenerativeAI({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY });
                const prompt = `Eres un experto en optimizar búsquedas para Google Places API. Tu tarea es refinar una consulta de búsqueda basándote en ejemplos de buenos y malos resultados de la búsqueda anterior.

Consulta Original: "${query}"

Buenos Ejemplos (los que queremos encontrar más):
${JSON.stringify(goodExamples)}

Malos Ejemplos (los que queremos evitar):
${JSON.stringify(badExamples)}

Analiza los patrones. ¿Qué tipos o palabras clave tienen en común los buenos ejemplos? ¿Y los malos?
Genera una 'evolvedQuery' que sea más específica. Usa términos de inclusión y exclusión (con un guion, ej: -consultoría) para mejorar la precisión.
La nueva consulta debe estar en español y ser concisa.
Devuelve solo un objeto JSON con 'evolvedQuery' y 'reasoning'.`;
                
                const { object } = await generateObject({
                    model: google('models/gemini-2.5-pro'),
                    schema: RefineQuerySchema,
                    prompt: prompt,
                });
                effectiveQuery = object.evolvedQuery;
                console.log(`[Pipeline] Evolved Query: ${effectiveQuery}. Reason: ${object.reasoning}`);
            } catch (e) {
                console.error("[Pipeline] Query refinement failed, using original query.", e);
            }
        }
    }


    const runId = uuidv4();

    const stream = new ReadableStream<string>({
        async start(controller) {
            const startTime = Date.now();

            // Función para enviar eventos al cliente a través del stream
            function emit(event: PipelineEvent) {
                try {
                    controller.enqueue(JSON.stringify(event) + '\n');
                } catch (e) {
                    console.error('[Pipeline] Error writing to stream:', e);
                }
            }

            try {
                // ═══ FASE 1: Comprensión de Intención ═══
                emit({ type: 'phase_start', phase: 1, name: 'Comprensión de Intención' });
                const phase1Result = await executePhase1(effectiveQuery);
                emit({ type: 'phase_complete', phase: 1, summary: `ICP: ${phase1Result.icp.summary} (Confianza: ${Math.round(phase1Result.confidence * 100)}%)` });
                const icp = phase1Result.icp;

                // ═══ FASE 2: Generación de Queries ═══
                emit({ type: 'phase_start', phase: 2, name: 'Generación de Queries' });
                const phase2Result = await executePhase2(icp);
                emit({ type: 'phase_complete', phase: 2, summary: `${phase2Result.strategies.length} queries | ${phase2Result.exclusionKeywords.length} exclusiones` });

                // ═══ FASE 3: Descubrimiento ═══
                emit({ type: 'phase_start', phase: 3, name: 'Descubrimiento Multi-Fuente' });
                const existingIds = previousCandidates.map(c => c.id);
                const phase3Result = await executePhase3(phase2Result.strategies, region, existingIds);
                emit({ type: 'candidate_discovered', count: phase3Result.candidates.length });
                emit({ type: 'phase_complete', phase: 3, summary: `${phase3Result.candidates.length} candidatos (${phase3Result.totalBeforeDedup} antes de dedup)` });

                if (phase3Result.candidates.length === 0) {
                    const suggestions = await generateSearchSuggestions(query, icp, 0, 0);
                    const result: PipelineResult = {
                        runId, candidates: [],
                        report: { totalDiscovered: 0, totalAfterPreFilter: 0, totalAnalyzed: 0, totalQualified: 0, totalDoubtful: 0, totalRejected: 0, rejectedDetails: [], executionTimeMs: Date.now() - startTime, estimatedTokens: 500, suggestions },
                        suggestions,
                    };
                    emit({ type: 'pipeline_complete', result });
                    controller.close();
                    return;
                }

                // ═══ FASE 4: Pre-Filtrado ═══
                emit({ type: 'phase_start', phase: 4, name: 'Pre-Filtrado Inteligente' });
                const phase4Result = await executePhase4(phase3Result.candidates, icp, phase2Result.exclusionKeywords);
                emit({ type: 'phase_complete', phase: 4, summary: `${phase4Result.stats.passed} pasaron | ${phase4Result.stats.rejected} descartados` });

                if (phase4Result.passed.length === 0) {
                    const suggestions = await generateSearchSuggestions(query, icp, phase3Result.candidates.length, 0);
                    const result: PipelineResult = {
                        runId, candidates: [],
                        report: { totalDiscovered: phase3Result.candidates.length, totalAfterPreFilter: 0, totalAnalyzed: 0, totalQualified: 0, totalDoubtful: 0, totalRejected: phase4Result.stats.rejected, rejectedDetails: phase4Result.rejected, executionTimeMs: Date.now() - startTime, estimatedTokens: 1000, suggestions },
                        suggestions,
                    };
                    emit({ type: 'pipeline_complete', result });
                    controller.close();
                    return;
                }

                // ═══ FASE 5: Análisis Web Profundo ═══
                emit({ type: 'phase_start', phase: 5, name: 'Análisis Web Profundo' });
                const phase5Result = await executePhase5(phase4Result.passed, icp);
                emit({ type: 'phase_complete', phase: 5, summary: `${phase5Result.analyses.length} webs analizadas | ${phase5Result.errors.length} errores` });

                if (phase5Result.analyses.length === 0) {
                    const result: PipelineResult = {
                        runId, candidates: [],
                        report: { totalDiscovered: phase3Result.candidates.length, totalAfterPreFilter: phase4Result.stats.passed, totalAnalyzed: 0, totalQualified: 0, totalDoubtful: 0, totalRejected: phase4Result.stats.rejected + phase5Result.errors.length, rejectedDetails: phase4Result.rejected, executionTimeMs: Date.now() - startTime, estimatedTokens: 2000 },
                    };
                    emit({ type: 'pipeline_complete', result });
                    controller.close();
                    return;
                }

                // ═══ FASE 6: Scoring Multidimensional ═══
                emit({ type: 'phase_start', phase: 6, name: 'Scoring Multidimensional' });
                const phase6Result = await executePhase6(phase5Result.analyses, icp);
                for (const score of phase6Result.scores) {
                    const candidate = phase4Result.passed.find(c => c.id === score.candidateId);
                    emit({ type: 'candidate_analyzed', candidateId: score.candidateId, name: candidate?.name || 'Desconocido', score: score.totalScore, verdict: score.verdict });
                }
                const qualifiedCount = phase6Result.scores.filter(s => s.verdict === 'Cualificado').length;
                const doubtfulCount = phase6Result.scores.filter(s => s.verdict === 'Dudoso').length;
                const discardedCount = phase6Result.scores.filter(s => s.verdict === 'Descartado').length;
                emit({ type: 'phase_complete', phase: 6, summary: `${qualifiedCount} cualificados | ${doubtfulCount} dudosos | ${discardedCount} descartados` });

                // ═══ FASE 7: Enriquecimiento ═══
                emit({ type: 'phase_start', phase: 7, name: 'Enriquecimiento Automático' });
                const phase7Result = await executePhase7(phase4Result.passed, phase5Result.analyses, phase6Result.scores);
                emit({ type: 'phase_complete', phase: 7, summary: `${phase7Result.enrichments.length} leads enriquecidos` });

                // ═══ FASE 8: Outreach ═══
                emit({ type: 'phase_start', phase: 8, name: 'Compilación y Outreach' });
                const qualifiedIds = phase6Result.scores.filter(s => s.verdict === 'Cualificado').map(s => s.candidateId);
                const candidateNames = new Map(phase4Result.passed.map(c => [c.id, c.name]));
                const phase8Result = await executePhase8(qualifiedIds, candidateNames, phase5Result.analyses, phase6Result.scores, phase7Result.enrichments, icp, phase3Result.candidates.length);
                emit({ type: 'phase_complete', phase: 8, summary: `${phase8Result.briefs.length} briefs generados` });

                // ═══ COMBINAR RESULTADOS FINALES ═══
                const finalCandidates: EnrichedCandidate[] = phase6Result.scores
                    .filter(score => score.verdict !== 'Descartado')
                    .map(score => {
                        const raw = phase4Result.passed.find(c => c.id === score.candidateId)!;
                        const analysis = phase5Result.analyses.find(a => a.candidateId === score.candidateId)!;
                        const enrichment = phase7Result.enrichments.find(e => e.candidateId === score.candidateId);
                        const brief = phase8Result.briefs.find(b => b.candidateId === score.candidateId);
                        return {
                            id: score.candidateId, name: raw.name, website: raw.website,
                            address: raw.address, phone: raw.phone, types: raw.types,
                            discoverySource: raw.discoverySource, webAnalysis: analysis, icpScore: score,
                            contact: enrichment?.contact || null, cnae: enrichment?.cnae || null,
                            competitiveIntel: enrichment?.competitive || null, outreachBrief: brief || null,
                        };
                    })
                    .sort((a, b) => b.icpScore.totalScore - a.icpScore.totalScore);

                let suggestions: { reasoning: string; queries: string[] } | undefined;
                if (qualifiedCount < 3) {
                    suggestions = await generateSearchSuggestions(query, icp, phase3Result.candidates.length, qualifiedCount);
                }

                const report: ProspectReport = {
                    totalDiscovered: phase3Result.candidates.length,
                    totalAfterPreFilter: phase4Result.stats.passed,
                    totalAnalyzed: phase5Result.analyses.length,
                    totalQualified: qualifiedCount,
                    totalDoubtful: doubtfulCount,
                    totalRejected: phase4Result.stats.rejected + discardedCount,
                    rejectedDetails: phase4Result.rejected,
                    executionTimeMs: Date.now() - startTime,
                    estimatedTokens: estimateTokenUsage(phase4Result.passed.length, phase5Result.analyses.length, phase7Result.enrichments.length, phase8Result.briefs.length),
                    suggestions,
                };

                emit({ type: 'pipeline_complete', result: { runId, candidates: finalCandidates, report, suggestions } });

            } catch (error: any) {
                // Check if it's an AI_APICallError or similar structure with more details
                if (error.name === 'AI_APICallError' && (error as any).url) {
                    const errorDetails = {
                        name: error.name,
                        message: error.message,
                        url: (error as any).url,
                        statusCode: (error as any).statusCode,
                        responseBody: (error as any).responseBody,
                        stack: error.stack,
                    };
                    const detailedError = `Se produjo un error de tipo "${errorDetails.name}":\n` +
                                          `Mensaje: ${errorDetails.message || 'No message available.'}\n` +
                                          `URL: ${errorDetails.url}\n` +
                                          `Status Code: ${errorDetails.statusCode || 'N/A'}\n` +
                                          `Response Body: ${typeof errorDetails.responseBody === 'string' ? errorDetails.responseBody : JSON.stringify(errorDetails.responseBody, null, 2) || 'N/A'}\n\n` +
                                          `Stack Trace:\n${errorDetails.stack || 'No stack available.'}`;
                    emit({ type: 'pipeline_error', error: detailedError });
                } else {
                    // Fallback to the generic error message
                    const detailedError = `Se produjo un error de tipo "${error.name || 'UnknownType'}":\n${error.message || 'No message available.'}${error.stack ? `\n\nStack Trace:\n${error.stack}` : ''}`;
                    emit({ type: 'pipeline_error', error: detailedError });
                }
            } finally {
                controller.close();
            }
        },
    });

    return stream;
}

function estimateTokenUsage(preFilterCount: number, analyzeCount: number, enrichCount: number, briefCount: number): number {
    return 400 + 300 + Math.ceil(preFilterCount / 8) * 150 + analyzeCount * 500 + analyzeCount * 300 + enrichCount * 600 + briefCount * 400;
}
