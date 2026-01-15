'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { SearchBar } from '@/components/ui/search-bar';
import { SearchBackground } from '@/components/ui/search-background';
import LoadingLines from '@/components/ui/loading-lines';
import { Bot, Zap } from 'lucide-react';
import { useSearch } from '@/hooks/use-search-store';

const Header = () => (
  <motion.div
    initial={{ opacity: 0, y: -20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5 }}
    className="text-center"
  >
    <div className="inline-flex items-center justify-center gap-3">
      <div className="p-3 bg-primary/10 rounded-xl border border-primary/20">
        <Bot className="w-8 h-8 text-primary" />
      </div>
      <h1 className="text-4xl md:text-5xl font-bold tracking-tighter text-foreground">
        Explorador Inteligente
      </h1>
    </div>
    <p className="mt-4 text-muted-foreground md:text-lg max-w-2xl mx-auto">
      Describe el cliente que buscas en lenguaje natural. La IA escaneará la web
      para encontrar prospectos que encajen con tu perfil.
    </p>
  </motion.div>
);

const SearchResults = () => {
    return (
        <div className="w-full max-w-4xl mx-auto mt-12 text-center">
            <p className="text-muted-foreground">La funcionalidad de búsqueda IA está desactivada por el momento.</p>
        </div>
    );
};

export default function SearchPage() {
  const [query, setQuery] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // AI functionality is disabled.
    console.log("Search submitted (AI disabled):", query);
  };
  
  const isSearching = false; // Hardcoded as AI is disabled

  return (
    <div className="relative flex flex-col items-center justify-center min-h-[calc(100vh-140px)] w-full overflow-hidden p-4 md:p-8">
      <SearchBackground />
      <div className="relative z-10 flex flex-col items-center justify-center w-full h-full">
        <div className="w-full max-w-3xl">
          {isSearching ? (
            <div className="flex flex-col items-center justify-center h-64">
              <LoadingLines />
            </div>
          ) : (
            <motion.div
              key="search-input"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.4 }}
              className="space-y-12"
            >
              <Header />
              <SearchBar
                value={query}
                onChange={setQuery}
                onSubmit={handleSubmit}
                placeholder="Ej: Empresas de cosmética vegana que exportan a Francia..."
              />
            </motion.div>
          )}

          {!isSearching && <SearchResults />}
        </div>
      </div>
    </div>
  );
}
