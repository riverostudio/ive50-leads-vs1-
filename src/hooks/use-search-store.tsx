
'use client';

import { useState, createContext, useContext, useMemo, ReactNode, useCallback, useEffect } from 'react';
import { prospectLeads } from '@/ai/flows/prospect-flow';
import type { ProspectInput, ProspectOutput } from '@/lib/types';
import { useTaskManager } from './use-task-manager';

interface SearchState {
    isSearching: boolean;
    searchQuery: ProspectInput | null;
    searchResult: ProspectOutput | null;
    searchError: string | null;
    hasUnseenResults: boolean;
    startSearch: (input: ProspectInput) => void;
    prospectMore: () => void;
    clearSearch: () => void;
    clearSearchNotification: () => void;
}

const SearchContext = createContext<SearchState | undefined>(undefined);

export function SearchProvider({ children }: { children: ReactNode }) {
  const { runTask, tasks } = useTaskManager();
  const [searchQuery, setSearchQuery] = useState<ProspectInput | null>(null);
  const [searchResult, setSearchResult] = useState<ProspectOutput | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasUnseenResults, setHasUnseenResults] = useState(false);
  const [processedTaskIds, setProcessedTaskIds] = useState<Set<string>>(new Set());

  const isSearching = useMemo(() => 
    tasks.some(t => t.name.startsWith('Búsqueda') && t.status === 'running'),
    [tasks]
  );
  
  const startSearch = useCallback((input: ProspectInput) => {
    setSearchQuery(input);
    setSearchResult(null);
    setSearchError(null);
    setHasUnseenResults(false);
    runTask(
        `Búsqueda Inicial: "${input.query}"`,
        null,
        prospectLeads(input)
    );
  }, [runTask]);

  const prospectMore = useCallback(() => {
    if (!searchQuery || !searchResult || isSearching) {
      return;
    }
    const excludedIds = searchResult.candidates.map(c => c.id);
    const newProspectInput: ProspectInput = { ...searchQuery, excludedIds };
    
    runTask(
        `Búsqueda Adicional: "${searchQuery.query}"`,
        null,
        prospectLeads(newProspectInput)
    );
  }, [searchQuery, searchResult, isSearching, runTask]);

  useEffect(() => {
    const completedTask = tasks.find(t => 
        t.name.startsWith('Búsqueda') && 
        (t.status === 'completed' || t.status === 'error') &&
        !processedTaskIds.has(t.id)
    );

    if (completedTask) {
        if (completedTask.status === 'completed') {
            const result = completedTask.result as ProspectOutput;
            
            if (completedTask.name.startsWith('Búsqueda Inicial')) {
                setSearchResult(result);
            } else { // Búsqueda Adicional
                setSearchResult(prevResult => {
                    if (!prevResult) return result;
                    
                    const allCandidates = [...prevResult.candidates, ...result.candidates];
                    const allRejected = [...(prevResult.report?.rejectedLeads || []), ...(result.report?.rejectedLeads || [])];

                    return {
                        candidates: allCandidates,
                        report: {
                            candidateCount: (prevResult.report?.candidateCount || 0) + (result.report?.candidateCount || 0),
                            qualifiedCount: allCandidates.filter(c => c.status === 'Cualificado').length,
                            doubtfulCount: allCandidates.filter(c => c.status === 'Dudoso').length,
                            rejectedCount: allRejected.length,
                            rejectedLeads: allRejected,
                        },
                    };
                });
            }

            if (result.candidates.length > 0) {
                setHasUnseenResults(true);
            }
        } else { // Error
            setSearchError(completedTask.error || 'Ocurrió un error desconocido durante la búsqueda.');
        }
        setProcessedTaskIds(prev => new Set(prev).add(completedTask.id));
    }
  }, [tasks, processedTaskIds]);

  const clearSearch = useCallback(() => {
    setSearchQuery(null);
    setSearchResult(null);
    setSearchError(null);
    setHasUnseenResults(false);
    setProcessedTaskIds(new Set());
  }, []);
  
  const clearSearchNotification = useCallback(() => {
    setHasUnseenResults(false);
  }, []);

  const value = useMemo(() => ({
    isSearching,
    isProspectingMore: isSearching, // Simplified for now
    searchQuery,
    searchResult,
    searchError,
    hasUnseenResults,
    startSearch,
    prospectMore,
    clearSearch,
    clearSearchNotification,
  }), [isSearching, searchQuery, searchResult, searchError, hasUnseenResults, startSearch, prospectMore, clearSearch, clearSearchNotification]);

  return (
    <SearchContext.Provider value={value}>
      {children}
    </SearchContext.Provider>
  );
}

export function useSearch() {
    const context = useContext(SearchContext);
    if(context === undefined) {
        throw new Error('useSearch must be used within a SearchProvider');
    }
    return context;
}
