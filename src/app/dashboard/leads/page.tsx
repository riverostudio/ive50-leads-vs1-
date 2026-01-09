"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { LEADS } from '@/lib/data';
import type { Lead } from '@/lib/types';
import { StyledCard } from '@/components/ui/styled-card';
import { Bot, Check, CheckCircle2, Globe, Link as LinkIcon, Settings, ShieldCheck, Webhook, ArrowRight, Search, ChevronsUpDown, Filter } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

const ActionButton = ({ icon, text, active, color }: { icon: React.ReactNode, text: string, active: boolean, color: 'blanco' | 'verde' }) => (
  <button
    disabled={active}
    className={`
      w-full flex items-center justify-between p-4 rounded-xl border transition-all duration-300 disabled:cursor-not-allowed
      ${active
        ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-400 dark:text-zinc-500'
        : color === 'blanco'
          ? 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:shadow-md'
          : 'bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 hover:shadow-lg hover:shadow-emerald-500/10'
      }
    `}
  >
    <div className="flex items-center gap-3">
      {icon}
      <span className="font-bold text-sm">{text}</span>
    </div>
    {active && <Check className="w-4 h-4" />}
  </button>
);

export default function LeadsPage() {
  const searchParams = useSearchParams();
  const [allLeads] = useState<Lead[]>(LEADS);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOrder, setSortOrder] = useState('score-desc');

  const filteredAndSortedLeads = useMemo(() => {
    let leads = allLeads.filter(lead => 
      lead.empresa.toLowerCase().includes(searchTerm.toLowerCase())
    );

    switch (sortOrder) {
      case 'score-desc':
        leads.sort((a, b) => b.score - a.score);
        break;
      case 'score-asc':
        leads.sort((a, b) => a.score - b.score);
        break;
      case 'name-asc':
        leads.sort((a, b) => a.empresa.localeCompare(b.empresa));
        break;
      case 'name-desc':
        leads.sort((a, b) => b.empresa.localeCompare(a.empresa));
        break;
    }

    return leads;
  }, [allLeads, searchTerm, sortOrder]);

  useEffect(() => {
    if (searchParams.get('id')) {
      const selectedId = searchParams.get('id');
      const leadFromUrl = allLeads.find(l => l.id === selectedId);
      if (leadFromUrl) setSelectedLead(leadFromUrl);
    } else if (filteredAndSortedLeads.length > 0) {
      setSelectedLead(filteredAndSortedLeads[0]);
    } else {
      setSelectedLead(null);
    }
  }, [searchParams, filteredAndSortedLeads, allLeads]);


  return (
    <div className="flex flex-col h-[calc(100vh-140px)]">
      {/* Search and Filters */}
      <div className="pb-6">
        <div className="relative">
           <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
           <Input 
            placeholder="Buscar por nombre de empresa..." 
            className="pl-12 w-full h-14 text-lg"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="mt-4 flex justify-end">
           <Select value={sortOrder} onValueChange={setSortOrder}>
            <SelectTrigger className="w-[240px]">
              <Filter className='w-4 h-4 mr-2 text-muted-foreground' />
              <SelectValue placeholder="Ordenar por..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="score-desc">Ordenar por Mayor Score</SelectItem>
              <SelectItem value="score-asc">Ordenar por Menor Score</SelectItem>
              <SelectItem value="name-asc">Ordenar por Nombre (A-Z)</SelectItem>
              <SelectItem value="name-desc">Ordenar por Nombre (Z-A)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
        {/* List */}
        <div className="lg:col-span-4 flex flex-col">
          <div className="overflow-y-auto pr-2 custom-scrollbar space-y-3">
            {filteredAndSortedLeads.map((lead) => (
              <div
                key={lead.id}
                onClick={() => setSelectedLead(lead)}
                className={`
                  p-4 rounded-xl cursor-pointer border transition-all duration-200 group
                  ${selectedLead?.id === lead.id
                    ? 'bg-emerald-500/10 border-emerald-500/50 shadow-lg shadow-emerald-500/10'
                    : 'bg-card border-border hover:bg-card/90 dark:hover:bg-white/5 hover:border-zinc-300 dark:hover:border-zinc-700'
                  }
                `}
              >
                <div className="flex justify-between items-start mb-1">
                  <h4 className={`font-bold text-base ${selectedLead?.id === lead.id ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'}`}>{lead.empresa}</h4>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${lead.score >= 90 ? 'bg-emerald-500 text-white' : lead.score >= 80 ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-500' : 'bg-secondary text-muted-foreground'}`}>
                    {lead.score}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mb-2">{lead.zona}</p>
                <div className="flex flex-wrap gap-1">
                  {lead.señales.slice(0, 2).map((s, i) => (
                    <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-secondary border border-border text-muted-foreground">{s}</span>
                  ))}
                </div>
              </div>
            ))}
            {filteredAndSortedLeads.length === 0 && (
              <div className="text-center text-sm text-muted-foreground py-10">
                No se encontraron leads.
              </div>
            )}
          </div>
        </div>

        {/* Detail */}
        <div className="lg:col-span-8 h-full flex flex-col min-h-0">
          {selectedLead ? (
            <StyledCard className="h-full flex flex-col !p-0 overflow-hidden relative">
              <div className="p-8 border-b border-border bg-white/30 dark:bg-zinc-900/30 relative">
                <div className="absolute top-0 right-0 p-32 bg-emerald-500/5 blur-3xl rounded-full pointer-events-none -z-1"></div>
                <div className="flex justify-between items-start relative z-10">
                  <div>
                    <h2 className="text-3xl font-bold text-foreground mb-2">{selectedLead.empresa}</h2>
                    <a href={`https://${selectedLead.web}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm hover:text-emerald-500 transition-colors">
                      <Globe className="w-4 h-4" /> {selectedLead.web} <ArrowRight className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-muted-foreground uppercase font-bold tracking-widest mb-1">Hive Score</div>
                    <div className="text-4xl font-bold text-foreground drop-shadow-[0_0_10px_rgba(16,185,129,0.5)]">{selectedLead.score}</div>
                  </div>
                </div>
              </div>

              <div className="p-8 space-y-8 overflow-y-auto flex-1 custom-scrollbar bg-secondary/30 dark:bg-black/10">
                <div className="bg-white dark:bg-card border border-border rounded-2xl p-6 relative group overflow-hidden">
                  <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
                  <div className="absolute -inset-1 bg-emerald-500/10 blur opacity-0 group-hover:opacity-100 transition duration-500 -z-1"></div>
                  <h3 className="text-emerald-600 dark:text-emerald-400 font-bold text-sm uppercase flex items-center gap-2 mb-3">
                    <Bot className="w-4 h-4" /> Análisis de Inteligencia
                  </h3>
                  <p className="text-foreground/80 text-base leading-relaxed relative z-10">
                    {selectedLead.analisisIA}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <h4 className="text-muted-foreground text-xs font-bold uppercase mb-4 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4" /> Señales Detectadas
                    </h4>
                    <div className="space-y-2">
                      {selectedLead.señales.map((s, i) => (
                        <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-secondary/70 dark:bg-zinc-800/50 border border-border">
                          <span className="text-sm text-foreground/90">{s}</span>
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-muted-foreground text-xs font-bold uppercase mb-4 flex items-center gap-2">
                      <Settings className="w-4 h-4" /> Integraciones
                    </h4>
                    <div className="space-y-3">
                      <ActionButton
                        icon={<LinkIcon className="w-4 h-4" />}
                        text={selectedLead.sincronizado ? "Sincronizado con Notion" : "Enviar a Notion"}
                        active={selectedLead.sincronizado}
                        color="blanco"
                      />
                      <ActionButton
                        icon={<Webhook className="w-4 h-4" />}
                        text="Ejecutar Workflows n8n"
                        active={selectedLead.n8nActivo}
                        color="verde"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </StyledCard>
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground bg-card border rounded-2xl">
              Selecciona un lead para ver detalles o realiza una búsqueda.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
