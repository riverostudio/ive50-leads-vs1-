
'use client';

import { useState, createContext, useContext, useMemo, ReactNode, useCallback, useEffect } from 'react';
import { prospectLeads } from '@/ai/flows/prospect-flow';
import type { ProspectInput, ProspectOutput } from '@/lib/types';

interface SearchState {
    isSearching: boolean;
    isProspectingMore: boolean;
    searchQuery: ProspectInput | null;
    searchResult: ProspectOutput | null;
    searchError: string | null;
    hasUnseenResults: boolean;
    canProspectMore: boolean;
    startSearch: (input: ProspectInput) => Promise<void>;
    prospectMore: () => Promise<void>;
    clearSearch: () => void;
    clearSearchNotification: () => void;
}

const SearchContext = createContext<SearchState | undefined>(undefined);

export function SearchProvider({ children }: { children: ReactNode }) {
  const [isSearching, setIsSearching] = useState(false);
  const [isProspectingMore, setIsProspectingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState<ProspectInput | null>(null);
  const [searchResult, setSearchResult] = useState<ProspectOutput | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasUnseenResults, setHasUnseenResults] = useState(false);
  const [canProspectMore, setCanProspectMore] = useState(false);

  const startSearch = useCallback(async (input: ProspectInput) => {
    setIsSearching(true);
    setSearchQuery(input);
    setSearchResult(null);
    setSearchError(null);
    setHasUnseenResults(false);
    setCanProspectMore(false);
    
    try {
        const res = await prospectLeads(input);
        
        // Ensure the report numbers are consistent.
        const qualifiedCount = res.candidates.filter(c => c.status === 'Cualificado').length;
        const doubtfulCount = res.candidates.filter(c => c.status === 'Dudoso').length;
        
        if (res.report) {
            res.report.qualifiedCount = qualifiedCount;
            res.report.doubtfulCount = doubtfulCount;
        }

        setSearchResult(res);
        if (res.candidates.length > 0) {
            setHasUnseenResults(true);
        }
        setCanProspectMore(res.candidates.length > 0);
    } catch (e: any) {
        console.error("Search failed:", e);
        setSearchError(e.message || "An unexpected error occurred during the search.");
    } finally {
        setIsSearching(false);
    }
  }, []);

  const prospectMore = useCallback(async () => {
    if (!searchQuery || !searchResult || isProspectingMore || isSearching) {
      return;
    }

    setIsProspectingMore(true);
    setSearchError(null);

    const excludedIds = searchResult.candidates.map(c => c.id);
    const newProspectInput: ProspectInput = { ...searchQuery, excludedIds };

    try {
      const newResult = await prospectLeads(newProspectInput);

      if (newResult.candidates.length === 0) {
        setCanProspectMore(false);
        // Optionally, show a toast notification that no more leads were found
      }

      setSearchResult(prevResult => {
        if (!prevResult) return newResult; // Should not happen in this flow

        const allCandidates = [...prevResult.candidates, ...newResult.candidates];
        const allRejected = [...(prevResult.report?.rejectedLeads || []), ...(newResult.report?.rejectedLeads || [])];

        return {
          candidates: allCandidates,
          report: {
            candidateCount: (prevResult.report?.candidateCount || 0) + (newResult.report?.candidateCount || 0),
            qualifiedCount: allCandidates.filter(c => c.status === 'Cualificado').length,
            doubtfulCount: allCandidates.filter(c => c.status === 'Dudoso').length,
            rejectedCount: allRejected.length,
            rejectedLeads: allRejected,
          },
        };
      });

    } catch (e: any) {
      console.error("Prospect more failed:", e);
      setSearchError(e.message || "An unexpected error occurred during the search.");
    } finally {
      setIsProspectingMore(false);
    }
  }, [searchQuery, searchResult, isProspectingMore, isSearching]);


  const clearSearch = useCallback(() => {
    setIsSearching(false);
    setIsProspectingMore(false);
    setSearchQuery(null);
    setSearchResult(null);
    setSearchError(null);
    setHasUnseenResults(false);
    setCanProspectMore(false);
  }, []);
  
  const clearSearchNotification = useCallback(() => {
    setHasUnseenResults(false);
  }, []);

  const value = useMemo(() => ({
    isSearching,
    isProspectingMore,
    searchQuery,
    searchResult,
    searchError,
    hasUnseenResults,
    canProspectMore,
    startSearch,
    prospectMore,
    clearSearch,
    clearSearchNotification,
  }), [isSearching, isProspectingMore, searchQuery, searchResult, searchError, hasUnseenResults, canProspectMore, startSearch, prospectMore, clearSearch, clearSearchNotification]);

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
