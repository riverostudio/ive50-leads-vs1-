
'use client';

import { useState, useCallback, useRef } from 'react';
import type { ProspectPipelineState, EnrichedCandidate, ProspectReport, PhaseStatus, PhaseNumber } from '../lib/types';
import type { PipelineEvent, PipelineResult } from '../actions/prospect-actions';

export interface UseProspectEngineReturn {
    state: ProspectPipelineState;
    startProspecting: (query: string, region?: string) => Promise<void>;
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
}

const INITIAL_PHASES: PhaseStatus[] = [
    { phase: 1, name: 'Comprensión de Intención', status: 'pending' },
    { phase: 2, name: 'Generación de Queries', status: 'pending' },
    { phase: 3, name: 'Descubrimiento Multi-Fuente', status: 'pending' },
    { phase: 4, name: 'Pre-Filtrado Inteligente', status: 'pending' },
    { phase: 5, name: 'Análisis Web Profundo', status: 'pending' },
    { phase: 6, name: 'Scoring Multidimensional', status: 'pending' },
    { phase: 7, name: 'Enriquecimiento Automático', status: 'pending' },
    { phase: 8, name: 'Compilación y Outreach', status: 'pending' },
];

function createInitialState(): ProspectPipelineState {
    return { runId: '', originalQuery: '', status: 'idle', phases: [...INITIAL_PHASES], currentPhase: null, data: {}, finalCandidates: [], report: null, startedAt: 0 };
}

export function useProspectEngine(): UseProspectEngineReturn {
    const [state, setState] = useState<ProspectPipelineState>(createInitialState());
    const [events, setEvents] = useState<PipelineEvent[]>([]);
    const [error, setError] = useState<string | null>(null);
    const cancelledRef = useRef(false);

    const updatePhaseStatus = useCallback((phaseNum: number, updates: Partial<PhaseStatus>) => {
        setState(prev => ({
            ...prev,
            phases: prev.phases.map(p => p.phase === phaseNum ? { ...p, ...updates } : p),
            currentPhase: updates.status === 'running' ? phaseNum as PhaseNumber : prev.currentPhase,
        }));
    }, []);

    const addEvent = useCallback((event: PipelineEvent) => {
        setEvents(prev => [...prev, event]);
    }, []);

    const handlePipelineEvent = useCallback((event: PipelineEvent) => {
        addEvent(event);
        switch (event.type) {
            case 'phase_start':
                updatePhaseStatus(event.phase, { status: 'running', startedAt: Date.now() });
                break;
            case 'phase_progress':
                updatePhaseStatus(event.phase, { progress: event.progress });
                break;
            case 'phase_complete':
                updatePhaseStatus(event.phase, { status: 'completed', completedAt: Date.now(), progress: 100 });
                break;
            case 'phase_error':
                updatePhaseStatus(event.phase, { status: 'error', error: event.error, completedAt: Date.now() });
                break;
            case 'candidate_analyzed':
                setState(prev => {
                    const phase6 = prev.phases.find(p => p.phase === 6);
                    return { ...prev, phases: prev.phases.map(p => p.phase === 6 ? { ...p, itemsProcessed: (phase6?.itemsProcessed || 0) + 1 } : p) };
                });
                break;
            case 'pipeline_complete':
                setState(prev => ({ ...prev, status: 'completed', finalCandidates: event.result.candidates, report: event.result.report, completedAt: Date.now() }));
                break;
            case 'pipeline_error':
                setError(event.error);
                setState(prev => ({ ...prev, status: 'error' }));
                break;
        }
    }, [addEvent, updatePhaseStatus]);

    const startProspecting = useCallback(async (query: string, region: string = 'Madrid') => {
        cancelledRef.current = false;
        setError(null); setEvents([]);
        setState({ ...createInitialState(), runId: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(), originalQuery: query, status: 'running', startedAt: Date.now() });
        try {
            const { runProspectPipeline } = await import('../actions/prospect-actions');
            const result = await runProspectPipeline(query, region, handlePipelineEvent);
            if (!cancelledRef.current) {
                setState(prev => ({ ...prev, status: 'completed', finalCandidates: result.candidates, report: result.report, completedAt: Date.now() }));
            }
        } catch (err: any) {
            if (!cancelledRef.current) {
                setError(err?.message || 'Error desconocido en el pipeline');
                setState(prev => ({ ...prev, status: 'error' }));
            }
        }
    }, [handlePipelineEvent]);

    const cancelProspecting = useCallback(() => {
        cancelledRef.current = true;
        setState(prev => ({ ...prev, status: 'cancelled' as any }));
    }, []);

    const clearResults = useCallback(() => {
        setState(createInitialState()); setEvents([]); setError(null);
    }, []);

    const isRunning = state.status === 'running';
    const currentPhase = state.phases.find(p => p.status === 'running') || null;
    const overallProgress = (() => {
        const completedPhases = state.phases.filter(p => p.status === 'completed').length;
        const currentPhaseProgress = currentPhase?.progress || 0;
        return Math.round((completedPhases * 12.5) + (currentPhaseProgress * 0.125));
    })();

    return {
        state, startProspecting, cancelProspecting, clearResults, isRunning, currentPhase,
        candidates: state.finalCandidates, report: state.report,
        suggestions: state.report?.suggestions || null, error, originalQuery: state.originalQuery,
        events, overallProgress,
    };
}
