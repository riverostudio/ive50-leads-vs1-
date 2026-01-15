'use client';

import { useState, createContext, useContext, useMemo, ReactNode, useCallback } from 'react';
import type { Lead } from '@/lib/types';

// The AI flow was removed, so we stub out the input/output types.
type ProspectInput = {
    query: string;
    region: string;
};

// Based on the structure required by the search page UI
type ProspectOutput = {
  leads: Lead[];
  report: {
    candidateCount: number;
    analyzedCount: number;
    rejectedLeads: {
      companyName: string;
      websiteUrl?: string;
      reason: string;
      details?: string;
    }[];
  };
};


interface SearchState {
    isSearching: boolean;
    searchQuery: ProspectInput | null;
    searchResult: ProspectOutput | null;
    searchError: string | null;
    startSearch: (input: ProspectInput) => Promise<void>;
    clearSearch: () => void;
}

const SearchContext = createContext<SearchState | undefined>(undefined);

export function SearchProvider({ children }: { children: ReactNode }) {
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState<ProspectInput | null>(null);
  const [searchResult, setSearchResult] = useState<ProspectOutput | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const startSearch = useCallback(async (input: ProspectInput) => {
    setIsSearching(true);
    setSearchQuery(input);
    setSearchResult(null);
    setSearchError(null);
    
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const res: ProspectOutput = {
      leads: [],
      report: {
        candidateCount: 0,
        analyzedCount: 0,
        rejectedLeads: [
          {
            companyName: 'N/A',
            websiteUrl: 'N/A',
            reason: 'AI_DISABLED',
            details: 'La prospección con IA está deshabilitada (modo UI solo).',
          },
        ],
      },
    };
    
    setSearchResult(res);
    setIsSearching(false);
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
