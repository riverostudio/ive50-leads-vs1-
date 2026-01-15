
'use client';

import { useState, createContext, useContext, useMemo, ReactNode, useCallback } from 'react';

// Define a minimal, empty output type since the original is removed
type AiSearchForLeadsOutput = { leads: any[] };

interface SearchState {
    isSearching: boolean;
    searchQuery: string | null;
    searchResult: AiSearchForLeadsOutput | null;
    searchError: string | null;
    startSearch: (query: string) => void;
    stopSearch: () => void;
    setSearchResult: (result: AiSearchForLeadsOutput | null) => void;
}

const SearchContext = createContext<SearchState | undefined>(undefined);

export function SearchProvider({ children }: { children: ReactNode }) {
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState<string | null>(null);
  const [searchResult, setSearchResult] = useState<AiSearchForLeadsOutput | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const startSearch = useCallback(async (query: string) => {
    // Do nothing, AI is disabled.
    console.log("AI Search is disabled.");
  }, []);

  const stopSearch = useCallback(() => {
    setIsSearching(false);
    setSearchQuery(null);
    setSearchResult(null);
    setSearchError(null);
  }, []);
  
  const value = useMemo(() => ({
    isSearching,
    searchQuery,
    searchResult,
    searchError,
    startSearch,
    stopSearch,
    setSearchResult
  }), [isSearching, searchQuery, searchResult, searchError, startSearch, stopSearch]);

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
