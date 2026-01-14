
"use client";

import React, { useState } from "react";
import { useRouter } from 'next/navigation';
import { useSearch } from "@/hooks/use-search-store";
import { SearchBar } from "@/components/ui/search-bar";
import { SearchBackground } from "@/components/ui/search-background";
import { motion } from "framer-motion";

export default function SearchPage() {
    const { isSearching, startSearch } = useSearch();
    const [query, setQuery] = useState("");
    const router = useRouter();
    
    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (!query || isSearching) return;
        startSearch(query);
        router.push('/dashboard/search/loading');
    };

    return (
        <section className="relative flex flex-1 flex-col overflow-hidden">
            {/* Fondo animado */}
            <div className="pointer-events-none absolute inset-0 z-0">
                <SearchBackground />
            </div>

            {/* Contenido centrado */}
            <div className="relative z-10 flex flex-1 items-center justify-center p-4">
                <div className="w-full max-w-4xl text-center space-y-6">
                    <motion.h1 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                        className="text-5xl sm:text-6xl md:text-7xl font-bold tracking-tighter text-foreground"
                    >
                       Explorador Inteligente
                    </motion.h1>
                    <div className="mx-auto w-full max-w-3xl">
                        <SearchBar 
                            value={query}
                            onChange={setQuery}
                            onSubmit={handleSearch}
                            placeholder='Ej: "Marcas de cosmética vegana que vendan en Reino Unido"'
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}
