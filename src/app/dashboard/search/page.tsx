"use client";

import React, { useState, useTransition } from "react";
import { Search, Loader2, Cpu, Terminal } from "lucide-react";
import { runAiSearch } from "./actions";
import { StyledCard } from "@/components/ui/styled-card";

export default function SearchPage() {
  const [isPending, startTransition] = useTransition();
  const [logs, setLogs] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query || isPending) return;

    setLogs([]);
    setAnalysisResult(null);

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
        if (result.data?.analysis) {
          setAnalysisResult(result.data.analysis);
        } else if (result.error) {
          setAnalysisResult(`Error: ${result.error}`);
        }
      }, stepDelay);
    });
  };

  return (
    <div className="max-w-4xl mx-auto pt-10 animate-in fade-in zoom-in-95 duration-500">
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono mb-6 shadow-[0_0_20px_rgba(16,185,129,0.1)]">
          <Cpu className="w-3 h-3" /> MOTOR GENKIT V1 ACTIVADO
        </div>
        <h1 className="text-5xl font-bold text-white mb-4 tracking-tight">
          ¿Qué buscas hoy?
        </h1>
        <p className="text-zinc-400 text-lg">
          La IA escaneará la huella digital para encontrar tus mejores leads.
        </p>
      </div>

      <form onSubmit={handleSearch} className="relative group mb-8 z-20">
        <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-500"></div>
        <div className="relative flex items-center bg-zinc-950 rounded-2xl border border-zinc-800 p-2 shadow-2xl">
          <Search className="ml-4 w-6 h-6 text-zinc-500 group-focus-within:text-emerald-500 transition-colors" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Ej: "Empresas de cosmética en Getafe que exporten"'
            className="w-full bg-transparent border-none focus:ring-0 text-white placeholder-zinc-600 text-lg md:text-xl h-14 px-4 font-light outline-none"
          />
          <button
            type="submit"
            disabled={isPending}
            className="bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-3 rounded-xl font-bold transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:scale-105 active:scale-95"
          >
            {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <span>Escanear</span>}
          </button>
        </div>
      </form>

      {(isPending || logs.length > 0) && (
        <div className="bg-black/80 rounded-xl border border-zinc-800 p-6 font-mono text-sm overflow-hidden shadow-2xl relative space-y-4">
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
              {isPending && !analysisResult && <div className="w-2 h-5 bg-emerald-500 animate-pulse inline-block align-middle ml-2"></div>}
            </div>
          </div>
          {analysisResult && (
            <StyledCard className="animate-in fade-in duration-500 mt-4">
               <h3 className="text-emerald-400 font-bold text-sm uppercase flex items-center gap-2 mb-3">
                  <Terminal className="w-4 h-4" /> Análisis Generado
                </h3>
              <p className="text-zinc-300 text-base leading-relaxed whitespace-pre-wrap">{analysisResult}</p>
            </StyledCard>
          )}
        </div>
      )}
    </div>
  );
}
