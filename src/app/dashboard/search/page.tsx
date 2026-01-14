"use client";

import React, { useState } from "react";
import { useRouter } from 'next/navigation';
import { useSearch } from "@/hooks/use-search-store";
import { motion } from "framer-motion";
import { SearchBar } from "@/components/ui/search-bar";
import { SearchBackground } from "@/components/ui/search-background";

export default function SearchPage() {
    const { isSearching, startSearch, searchResult } = useSearch();
    const [query, setQuery] = useState("");
    const router = useRouter();
    
    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (!query || isSearching) return;
        startSearch(query);
        router.push('/dashboard/search/loading');
    };

    // This page only shows the search bar. The results are handled by redirecting to the search/loading page
    // and then being available in the search hook. We can assume this page is for initiating searches.
    const hasOutput = false; 

    return (
        <div className="relative isolate flex flex-col flex-1 h-full">
            <SearchBackground />
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center">
                 <div className="w-full max-w-4xl mx-auto text-center space-y-6 px-4">
                    <motion.h1 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                        className="text-5xl sm:text-6xl md:text-7xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-foreground to-foreground/70"
                    >
                       Explorador Inteligente
                    </motion.h1>
                    <SearchBar 
                        value={query}
                        onChange={setQuery}
                        onSubmit={handleSearch}
                        placeholder='Ej: "Marcas de cosmética vegana que vendan en Reino Unido"'
                    />
                </div>
            </div>
        </div>
    );
}
