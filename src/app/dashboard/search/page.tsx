"use client";

import React, { useState, useTransition } from "react";
import { Search, Loader2, Cpu, Terminal, PlusCircle } from "lucide-react";
import { runAiSearch } from "./actions";
import { StyledCard } from "@/components/ui/styled-card";
import type { AiSearchForLeadsOutput } from "@/ai/flows/ai-search-for-leads";

export default function SearchPage() {
  const [isPending, startTransition] = useTransition();
  const [logs, setLogs] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [searchResult, setSearchResult] = useState<AiSearchForLeadsOutput | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query || isPending) return;

    setLogs([]);
    setSearchResult(null);
    setError(null);

    const steps = [
      "📡 Conectando satélites de datos...",
      `📍 Triangulando empresas en: "${query}"`,
      "🕷️ Spider-bot escaneando 150 dominios...",
      "🧠 Analizando stacks tecnológicos (Shopify/Magento)...",
      "📦 Detectando patrones logísticos internacionales...",
      "✅ Oportunidades de alto valor encontradas. Compilando análisis..."
    ];

    let stepDelay = 0;
    steps.forEach((step, i) => {
      stepDelay += 600;
      setTimeout(() => {
        setLogs(prev => [...prev, step]);
      }, stepDelay);
    });

    startTransition(async () => {
      const result = await runAiSearch(query);
      setTimeout(() => {
        if (result.data) {
          setSearchResult(result.data);
        } else if (result.error) {
          setError(`Error: ${result.error}`);
        }
      }, stepDelay);
    });
  };

  return (
    <div className="max-w-5xl mx-auto pt-10 animate-in fade-in zoom-in-95 duration-500">
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-xs font-mono mb-6 shadow-lg shadow-emerald-500/10">
          <Cpu className="w-3 h-3" /> MOTOR GENKIT V1.1 ACTIVADO
        </div>
        <h1 className="text-5xl font-bold text-foreground mb-4 tracking-tight">
          ¿Qué buscas hoy?
        </h1>
        <p className="text-muted-foreground text-lg">
          La IA escaneará la huella digital para encontrar tus mejores leads.
        </p>
      </div>

      <form onSubmit={handleSearch} className="relative group mb-8 z-20">
        <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-500"></div>
        <div className="relative flex items-center bg-card rounded-2xl border border-border p-2 shadow-xl shadow-black/5">
          <Search className="ml-4 w-6 h-6 text-zinc-400 group-focus-within:text-emerald-500 transition-colors" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Ej: "Empresas de cosmética en Getafe que exporten"'
            className="w-full bg-transparent border-none focus:ring-0 text-foreground placeholder-zinc-400 text-lg md:text-xl h-14 px-4 font-light outline-none"
          />
          <button
            type="submit"
            disabled={isPending}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-3 rounded-xl font-bold transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-emerald-500/30 hover:scale-105 active:scale-95"
          >
            {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <span>Escanear</span>}
          </button>
        </div>
      </form>

      {(isPending || logs.length > 0) && (
        <div className="bg-zinc-900/95 backdrop-blur-sm text-white rounded-xl border border-zinc-800 p-6 font-mono text-sm overflow-hidden shadow-2xl relative space-y-4">
          <div>
            <div className="flex gap-2 mb-4">
              <div className="w-3 h-3 rounded-full bg-red-500/50"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500/50"></div>
              <div className="w-3 h-3 rounded-full bg-green-500/50"></div>
            </div>
            <div className="space-y-3">
              {logs.map((log, i) => (
                <div key={i} className="animate-in slide-in-from-left-4 duration-300 flex items-center gap-3">
                  <span className="text-emerald-500">➜</span>
                  <span className="text-zinc-300">{log}</span>
                </div>
              ))}
              {isPending && !searchResult && !error && <div className="w-2 h-5 bg-emerald-500 animate-pulse inline-block align-middle ml-2"></div>}
            </div>
          </div>
          {error && (
            <StyledCard className="animate-in fade-in duration-500 mt-4 border-red-500/50 bg-red-500/5 text-red-400">
               <h3 className="font-bold text-sm uppercase flex items-center gap-2 mb-3">
                  <Terminal className="w-4 h-4" /> Error en el Análisis
                </h3>
              <p className="text-red-300 text-base leading-relaxed whitespace-pre-wrap">{error}</p>
            </StyledCard>
          )}
          {searchResult && searchResult.leads.length > 0 && (
            <div className="animate-in fade-in duration-500 mt-6">
               <h3 className="text-emerald-400 font-bold text-sm uppercase flex items-center gap-2 mb-4">
                  <Terminal className="w-4 h-4" /> Leads Potenciales Encontrados
                </h3>
                <div className="space-y-4">
                  {searchResult.leads.map((lead, index) => (
                    <StyledCard key={index} className="!p-4 bg-zinc-900 border-zinc-700 hover:bg-zinc-800">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-lg text-white">{lead.empresa}</h4>
                          <p className="text-xs text-zinc-400">{lead.zona} - {lead.sector}</p>
                           <a href={`https://${lead.web}`} target="_blank" rel="noopener noreferrer" className="text-xs text-emerald-400 hover:underline">{lead.web}</a>
                        </div>
                        <button className="bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/40 text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors">
                          <PlusCircle className="w-3 h-3" /> Añadir al Pipeline
                        </button>
                      </div>
                      <div className="mt-3 pt-3 border-t border-white/10">
                        <p className="text-sm text-zinc-300 mb-2">{lead.analisisIA}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {lead.señales.map((s, i) => (
                            <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-black/40 border border-zinc-800 text-cyan-400 font-mono">{s}</span>
                          ))}
                        </div>
                      </div>
                    </StyledCard>
                  ))}
                </div>
            </div>
          )}
           {searchResult && searchResult.leads.length === 0 && (
             <StyledCard className="animate-in fade-in duration-500 mt-4 bg-yellow-500/5 border-yellow-500/50 text-yellow-300">
               <h3 className="font-bold text-sm uppercase flex items-center gap-2 mb-3 text-yellow-400">
                  <Terminal className="w-4 h-4" /> No se encontraron resultados
                </h3>
              <p className="text-base leading-relaxed whitespace-pre-wrap">La búsqueda no produjo ningún lead que cumpliera los estrictos criterios. Prueba con una consulta más amplia.</p>
            </StyledCard>
           )}
        </div>
      )}
    </div>
  );
}
