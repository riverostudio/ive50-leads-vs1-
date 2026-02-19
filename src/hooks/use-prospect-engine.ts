
'use client';

import { useState, useCallback, useRef } from 'react';
import type { EnrichedCandidate, ProspectReport, PhaseStatus, PhaseNumber } from '../lib/types';
import type { PipelineEvent, PipelineResult } from '../actions/prospect-actions';

export interface UseProspectEngineReturn {
    startProspecting: (query: string, region?: string) => Promise<void>;
    prospectMore: () => void;
    cancelProspecting: () => void;
    clearResults: () => void;
    isRunning: boolean;
    currentPhase: PhaseStatus | null;
    candidates: EnrichedCandidate[];
    report: ProspectReport | null;
    suggestions: { reasoning: string; queries: string[] } | null;
    error: string | null;
    originalQuery: string;
    events: PipelineEvent[];
    overallProgress: number;
    phases: PhaseStatus[];
    runId: string;
}

const PHASE_NAMES: Record<number, string> = {
    1: 'Comprensión de Intención',
    2: 'Generación de Queries',
    3: 'Descubrimiento Multi-Fuente',
    4: 'Pre-Filtrado Inteligente',
    5: 'Análisis Web Profundo',
    6: 'Scoring Multidimensional',
    7: 'Enriquecimiento Automático',
    8: 'Compilación y Outreach',
};

function createInitialPhases(): PhaseStatus[] {
    return Array.from({ length: 8 }, (_, i) => ({
        phase: (i + 1) as PhaseNumber,
        name: PHASE_NAMES[i + 1],
        status: 'pending' as const,
    }));
}

export function useProspectEngine(): UseProspectEngineReturn {
    const [candidates, setCandidates] = useState<EnrichedCandidate[]>([]);
    const [report, setReport] = useState<ProspectReport | null>(null);
    const [suggestions, setSuggestions] = useState<{ reasoning: string; queries: string[] } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isRunning, setIsRunning] = useState(false);
    const [originalQuery, setOriginalQuery] = useState('');
    const [phases, setPhases] = useState<PhaseStatus[]>(createInitialPhases());
    const [events, setEvents] = useState<PipelineEvent[]>([]);
    const [overallProgress, setOverallProgress] = useState(0);
    const [runId, setRunId] = useState<string>('');
    const cancelledRef = useRef(false);
    const isAppendingRef = useRef(false);

    const handleEvent = useCallback((event: PipelineEvent) => {
        setEvents(prev => [...prev, event]);

        switch (event.type) {
            case 'phase_start':
                setPhases(prev => prev.map(p =>
                    p.phase === event.phase
                        ? { ...p, status: 'running' as const, startedAt: Date.now() }
                        : p
                ));
                break;

            case 'phase_progress':
                setPhases(prev => prev.map(p =>
                    p.phase === event.phase
                        ? { ...p, progress: event.progress }
                        : p
                ));
                break;

            case 'phase_complete':
                setPhases(prev => {
                    const updated = prev.map(p =>
                        p.phase === event.phase
                            ? { ...p, status: 'completed' as const, completedAt: Date.now(), progress: 100 }
                            : p
                    );
                    const completedCount = updated.filter(p => p.status === 'completed').length;
                    setOverallProgress(Math.round((completedCount / 8) * 100));
                    return updated;
                });
                break;

            case 'phase_error':
                setPhases(prev => prev.map(p =>
                    p.phase === event.phase
                        ? { ...p, status: 'error' as const, error: event.error, completedAt: Date.now() }
                        : p
                ));
                break;

            case 'pipeline_complete':
                if (isAppendingRef.current) {
                    setCandidates(prev => [...prev, ...event.result.candidates]);
                    setReport(prev => {
                        if (!prev) return event.result.report;
                        return {
                            ...prev,
                            totalDiscovered: prev.totalDiscovered + event.result.report.totalDiscovered,
                            totalAfterPreFilter: prev.totalAfterPreFilter + event.result.report.totalAfterPreFilter,
                            totalAnalyzed: prev.totalAnalyzed + event.result.report.totalAnalyzed,
                            totalQualified: prev.totalQualified + event.result.report.totalQualified,
                            totalDoubtful: prev.totalDoubtful + event.result.report.totalDoubtful,
                            totalRejected: prev.totalRejected + event.result.report.totalRejected,
                            rejectedDetails: [...prev.rejectedDetails, ...event.result.report.rejectedDetails],
                            executionTimeMs: prev.executionTimeMs + event.result.report.executionTimeMs,
                            estimatedTokens: prev.estimatedTokens + event.result.report.estimatedTokens,
                        };
                    });
                } else {
                    setRunId(event.result.runId);
                    setCandidates(event.result.candidates);
                    setReport(event.result.report);
                }
                setSuggestions(event.result.suggestions || null);
                setOverallProgress(100);
                setPhases(prev => prev.map(p => ({
                    ...p,
                    status: p.status === 'pending' ? 'completed' as const : p.status,
                    progress: 100,
                })));
                break;

            case 'pipeline_error':
                setError(event.error);
                break;
        }
    }, []);

    const startProspecting = useCallback(async (query: string, region: string = 'Madrid', options: { append?: boolean } = {}) => {
        isAppendingRef.current = !!options.append;
        
        if (!options.append) {
            cancelledRef.current = false;
            setError(null);
            setEvents([]);
            setCandidates([]);
            setReport(null);
            setSuggestions(null);
            setOriginalQuery(query);
            setRunId('');
        }
        
        setPhases(createInitialPhases());
        setOverallProgress(0);
        setIsRunning(true);
        setError(null);

        try {
            const { runProspectPipeline } = await import('../actions/prospect-actions');
            const previousCandidates = options.append ? candidates : [];
            const stream = await runProspectPipeline(query, region, previousCandidates);

            const reader = stream.getReader();
            const decoder = new TextDecoder();
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done || cancelledRef.current) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                    if (line.trim()) {
                        try {
                            const event: PipelineEvent = JSON.parse(line);
                            handleEvent(event);
                        } catch (e) {
                            console.warn('[Hook] Error parsing event:', line, e);
                        }
                    }
                }
            }

            if (buffer.trim() && !cancelledRef.current) {
                try {
                    const event: PipelineEvent = JSON.parse(buffer);
                    handleEvent(event);
                } catch (e) {
                    console.warn('[Hook] Error parsing final buffer:', e);
                }
            }

        } catch (err: any) {
            if (!cancelledRef.current) {
                setError(err?.message || 'Error desconocido en el pipeline');
                setPhases(prev => prev.map(p =>
                    p.status === 'running' ? { ...p, status: 'error' as const } : p
                ));
            }
        } finally {
            setIsRunning(false);
            isAppendingRef.current = false;
        }
    }, [handleEvent, candidates]);

    const prospectMore = useCallback(() => {
        if (isRunning || !originalQuery) return;
        startProspecting(originalQuery, 'Madrid', { append: true });
    }, [isRunning, originalQuery, startProspecting]);

    const cancelProspecting = useCallback(() => {
        cancelledRef.current = true;
        setIsRunning(false);
    }, []);

    const clearResults = useCallback(() => {
        setCandidates([]);
        setReport(null);
        setSuggestions(null);
        setError(null);
        setEvents([]);
        setPhases(createInitialPhases());
        setOverallProgress(0);
        setOriginalQuery('');
        setRunId('');
    }, []);

    const currentPhase = phases.find(p => p.status === 'running') || null;

    return {
        startProspecting, prospectMore, cancelProspecting, clearResults, isRunning, currentPhase,
        candidates, report, suggestions, error, originalQuery, events, overallProgress, phases, runId,
    };
}
