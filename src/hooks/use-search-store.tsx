
'use client';

import { useState, createContext, useContext, useMemo, ReactNode, useCallback } from 'react';
import type { AiSearchForLeadsOutput } from '@/ai/flows/ai-search-for-leads';
import { runAiSearch } from '@/app/dashboard/search/actions';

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
    if (isSearching) return;

    setIsSearching(true);
    setSearchQuery(query);
    setSearchResult(null);
    setSearchError(null);

    const result = await runAiSearch(query);
    
    // If the search was cancelled while fetching, don't update the state
    if (!isSearching) {
      return;
    }

    if (result.data) {
        setSearchResult(result.data);
    } else {
        setSearchError(result.error || 'An unknown error occurred.');
    }
    
    setIsSearching(false);
  }, [isSearching]);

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
