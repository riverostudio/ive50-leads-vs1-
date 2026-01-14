
"use client";

import React, { useState } from "react";
import { useRouter } from 'next/navigation';
import { useSearch } from "@/hooks/use-search-store";
import { motion } from "framer-motion";
import { SearchBar } from "@/components/ui/search-bar";
import { SearchBackground } from "@/components/ui/search-background";

export default function SearchPage() {
    const { isSearching, searchResult, startSearch } = useSearch();
    const [query, setQuery] = useState("");
    const router = useRouter();
    
    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (!query || isSearching) return;
        startSearch(query);
        router.push('/dashboard/search/loading');
    };
    
    // Since results are on another page, we check if a search has been completed
    // and show results there. This page is now just for starting a search.
    // If the user navigates back here and there are results, we can show them.
    // For now, per the new flow, this page is the "entry point".
    const hasResults = searchResult && searchResult.leads.length > 0;

    return (
        <div className="flex-1 flex flex-col relative isolate overflow-hidden">
            <SearchBackground />
            
            {/* Main content container that centers everything when there are no results */}
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                    className="w-full max-w-4xl mx-auto text-center space-y-6"
                >
                     <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-foreground to-foreground/70">
                       Explorador Inteligente
                    </h1>
                    <SearchBar 
                        value={query}
                        onChange={setQuery}
                        onSubmit={handleSearch}
                        placeholder='Ej: "Marcas de cosmética vegana que vendan en Reino Unido"'
                    />
                </motion.div>
            </div>
        </div>
    );
}
