"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { LEADS } from '@/lib/data';
import type { Lead } from '@/lib/types';
import { StyledCard } from '@/components/ui/styled-card';
import { Bot, Check, CheckCircle2, Globe, Link as LinkIcon, Settings, ShieldCheck, Webhook, ArrowRight } from 'lucide-react';

const ActionButton = ({ icon, text, active, color }: { icon: React.ReactNode, text: string, active: boolean, color: 'blanco' | 'verde' }) => (
  <button
    disabled={active}
    className={`
      w-full flex items-center justify-between p-4 rounded-xl border transition-all duration-300 disabled:cursor-not-allowed
      ${active
        ? 'bg-zinc-800 border-zinc-700 text-zinc-500'
        : color === 'blanco'
          ? 'bg-zinc-700/20 border-zinc-700/30 hover:bg-zinc-700/40 text-zinc-300 hover:shadow-[0_0_20px_rgba(200,200,200,0.1)]'
          : 'bg-emerald-600/10 border-emerald-600/30 hover:bg-emerald-600/20 text-emerald-400 hover:shadow-[0_0_20px_rgba(16,185,129,0.2)]'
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
  const [leads, setLeads] = useState<Lead[]>(LEADS);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  useEffect(() => {
    const selectedId = searchParams.get('id');
    const initialLead = leads.find(l => l.id === selectedId) || (leads.length > 0 ? leads[0] : null);
    setSelectedLead(initialLead);
  }, [searchParams, leads]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-300 h-[calc(100vh-140px)]">
      {/* List */}
      <div className="lg:col-span-4 flex flex-col gap-3 overflow-y-auto pr-2 pb-20 custom-scrollbar">
        {leads.map((lead) => (
          <div
            key={lead.id}
            onClick={() => setSelectedLead(lead)}
            className={`
              p-4 rounded-xl cursor-pointer border transition-all duration-200 group
              ${selectedLead?.id === lead.id
                ? 'bg-emerald-500/10 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.1)]'
                : 'bg-zinc-800/40 border-zinc-700/50 hover:bg-zinc-800 hover:border-zinc-600'
              }
            `}
          >
            <div className="flex justify-between items-start mb-1">
              <h4 className={`font-bold text-base ${selectedLead?.id === lead.id ? 'text-emerald-400' : 'text-zinc-200'}`}>{lead.empresa}</h4>
              <span className={`text-xs font-bold px-2 py-0.5 rounded ${lead.score >= 90 ? 'bg-emerald-500 text-black' : lead.score >= 80 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-700 text-zinc-400'}`}>
                {lead.score}
              </span>
            </div>
            <p className="text-xs text-zinc-500 mb-2">{lead.zona}</p>
            <div className="flex flex-wrap gap-1">
              {lead.señales.slice(0, 2).map((s, i) => (
                <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-black/40 border border-zinc-700 text-zinc-400">{s}</span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Detail */}
      <div className="lg:col-span-8 h-full flex flex-col">
        {selectedLead ? (
          <StyledCard className="h-full flex flex-col !p-0 overflow-hidden relative border-zinc-800">
            <div className="p-8 border-b border-white/5 bg-zinc-800/30 relative">
              <div className="absolute top-0 right-0 p-32 bg-emerald-500/5 blur-3xl rounded-full pointer-events-none -z-1"></div>
              <div className="flex justify-between items-start relative z-10">
                <div>
                  <h2 className="text-3xl font-bold text-white mb-2">{selectedLead.empresa}</h2>
                  <a href={`https://${selectedLead.web}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-emerald-400 text-sm hover:text-emerald-300 transition-colors">
                    <Globe className="w-4 h-4" /> {selectedLead.web} <ArrowRight className="w-3 h-3" />
                  </a>
                </div>
                <div className="text-right">
                  <div className="text-sm text-zinc-500 uppercase font-bold tracking-widest mb-1">Hive Score</div>
                  <div className="text-4xl font-bold text-white drop-shadow-[0_0_10px_rgba(16,185,129,0.5)]">{selectedLead.score}</div>
                </div>
              </div>
            </div>

            <div className="p-8 space-y-8 overflow-y-auto flex-1 custom-scrollbar bg-black/10">
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 relative group overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
                <div className="absolute -inset-1 bg-emerald-500/10 blur opacity-0 group-hover:opacity-100 transition duration-500 -z-1"></div>
                <h3 className="text-emerald-400 font-bold text-sm uppercase flex items-center gap-2 mb-3">
                  <Bot className="w-4 h-4" /> Análisis de Inteligencia
                </h3>
                <p className="text-zinc-300 text-base leading-relaxed relative z-10">
                  {selectedLead.analisisIA}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <h4 className="text-zinc-500 text-xs font-bold uppercase mb-4 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" /> Señales Detectadas
                  </h4>
                  <div className="space-y-2">
                    {selectedLead.señales.map((s, i) => (
                      <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/50 border border-zinc-700">
                        <span className="text-sm text-zinc-300">{s}</span>
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-zinc-500 text-xs font-bold uppercase mb-4 flex items-center gap-2">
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
          <div className="h-full flex items-center justify-center text-zinc-600">
            Selecciona un lead para ver detalles
          </div>
        )}
      </div>
    </div>
  );
}
