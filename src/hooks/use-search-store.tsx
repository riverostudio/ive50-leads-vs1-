
'use client';

import { useState, createContext, useContext, useMemo, ReactNode, useCallback, useEffect } from 'react';
import { prospectLeads, type ProspectInput, type ProspectOutput } from '@/ai/flows/prospect-flow';

interface SearchState {
    isSearching: boolean;
    searchQuery: ProspectInput | null;
    searchResult: ProspectOutput | null;
    searchError: string | null;
    hasUnseenResults: boolean;
    startSearch: (input: ProspectInput) => Promise<void>;
    clearSearch: () => void;
    clearSearchNotification: () => void;
}

const SearchContext = createContext<SearchState | undefined>(undefined);

export function SearchProvider({ children }: { children: ReactNode }) {
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState<ProspectInput | null>(null);
  const [searchResult, setSearchResult] = useState<ProspectOutput | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasUnseenResults, setHasUnseenResults] = useState(false);

  const startSearch = useCallback(async (input: ProspectInput) => {
    setIsSearching(true);
    setSearchQuery(input);
    setSearchResult(null);
    setSearchError(null);
    setHasUnseenResults(false);
    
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
    } catch (e: any) {
        console.error("Search failed:", e);
        setSearchError(e.message || "An unexpected error occurred during the search.");
    } finally {
        setIsSearching(false);
    }
  }, []);

  const clearSearch = useCallback(() => {
    setIsSearching(false);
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
    clearSearch,
    clearSearchNotification,
  }), [isSearching, searchQuery, searchResult, searchError, hasUnseenResults, startSearch, clearSearch, clearSearchNotification]);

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
