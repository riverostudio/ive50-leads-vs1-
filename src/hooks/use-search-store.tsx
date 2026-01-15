
'use client';

import { useState, createContext, useContext, useMemo, ReactNode, useCallback } from 'react';
import type { Lead } from '@/lib/types';
import { prospectLeads, type ProspectInput } from '@/ai/flows/prospect-flow';


interface SearchState {
    isSearching: boolean;
    searchQuery: ProspectInput | null;
    searchResult: Lead[] | null;
    searchError: string | null;
    startSearch: (input: ProspectInput) => Promise<void>;
    clearSearch: () => void;
}

const SearchContext = createContext<SearchState | undefined>(undefined);

export function SearchProvider({ children }: { children: ReactNode }) {
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState<ProspectInput | null>(null);
  const [searchResult, setSearchResult] = useState<Lead[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const startSearch = useCallback(async (input: ProspectInput) => {
    setIsSearching(true);
    setSearchQuery(input);
    setSearchResult(null);
    setSearchError(null);
    try {
        const results = await prospectLeads(input);
        if (results && results.length > 0) {
            setSearchResult(results);
        } else {
            setSearchResult([]); // No results found
        }
    } catch(err) {
        console.error("Search failed:", err);
        setSearchError("La búsqueda de IA ha fallado. Por favor, inténtalo de nuevo.");
    } finally {
        setIsSearching(false);
    }
  }, []);

  const clearSearch = useCallback(() => {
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
    clearSearch,
  }), [isSearching, searchQuery, searchResult, searchError, startSearch, clearSearch]);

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
