
'use client';

import { useState, createContext, useContext, useMemo, ReactNode, useCallback, useEffect } from 'react';
import { prospectLeads } from '@/ai/flows/prospect-flow';
import type { ProspectInput, ProspectOutput, Lead } from '@/lib/types';
import { useTaskManager } from './use-task-manager';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { doc, setDoc, collection } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';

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

  const firestore = useFirestore();
  const leadsCollection = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'leads');
  }, [firestore]);
  const { data: leads } = useCollection<Lead>(leadsCollection);

  const isSearching = useMemo(() => 
    tasks.some(t => (t.name.startsWith('Búsqueda') || t.name.startsWith('Búsqueda Evolutiva')) && t.status === 'running'),
    [tasks]
  );
  
  const startSearch = useCallback((input: ProspectInput) => {
    if (firestore) {
        const searchQueryId = uuidv4();
        const searchQueryRef = doc(firestore, 'searchQueries', searchQueryId);
        setDoc(searchQueryRef, {
            id: searchQueryId,
            query: input.query,
            timestamp: new Date().toISOString()
        }).catch(err => {
            // Silently fail. Logging this is not critical for user experience.
            console.error("Failed to log search query:", err);
        });
    }

    setSearchQuery(input);
    setSearchResult(null);
    setSearchError(null);
    setHasUnseenResults(false);
    setProcessedTaskIds(new Set());
    
    const allLeadIds = leads?.map(l => l.id) || [];
    
    runTask(
        `Búsqueda Inicial: "${input.query}"`,
        {},
        prospectLeads({ ...input, excludedIds: allLeadIds })
    );
  }, [runTask, leads, firestore]);

  const prospectMore = useCallback(() => {
    if (!searchQuery || !searchResult || isSearching) {
      return;
    }
    const existingResultIds = searchResult.candidates.map(c => c.id);
    const allLeadIds = leads?.map(l => l.id) || [];
    const excludedIds = [...new Set([...existingResultIds, ...allLeadIds])];
    
    const newProspectInput: ProspectInput = {
        ...searchQuery,
        excludedIds,
        previousCandidates: searchResult.candidates, // Pass previous candidates for refinement
    };
    
    runTask(
        `Búsqueda Evolutiva: "${searchQuery.query}"`, // Updated task name
        {},
        prospectLeads(newProspectInput)
    );
  }, [searchQuery, searchResult, isSearching, runTask, leads]);

  useEffect(() => {
    const completedTask = tasks.find(t => 
        (t.name.startsWith('Búsqueda') || t.name.startsWith('Búsqueda Evolutiva')) && 
        (t.status === 'completed' || t.status === 'error') &&
        !processedTaskIds.has(t.id)
    );

    if (completedTask) {
        if (completedTask.status === 'completed') {
            const result = completedTask.result as ProspectOutput;
            
            if (completedTask.name.startsWith('Búsqueda Inicial')) {
                setSearchResult(result);
            } else { // Búsqueda Adicional or Evolutiva
                setSearchResult(prevResult => {
                    if (!prevResult) return result;
                    
                    const allCandidates = [...prevResult.candidates, ...result.candidates];
                    const allRejected = [...(prevResult.report?.rejectedLeads || []), ...(result.report?.rejectedLeads || [])];

                    const uniqueCandidates = Array.from(new Map(allCandidates.map(c => [c.id, c])).values());

                    return {
                        candidates: uniqueCandidates,
                        report: {
                            candidateCount: (prevResult.report?.candidateCount || 0) + (result.report?.candidateCount || 0),
                            qualifiedCount: uniqueCandidates.filter(c => c.status === 'Cualificado').length,
                            doubtfulCount: uniqueCandidates.filter(c => c.status === 'Dudoso').length,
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
  }, []);
  
  const clearSearchNotification = useCallback(() => {
    setHasUnseenResults(false);
  }, []);

  const value = useMemo(() => ({
    isSearching,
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
