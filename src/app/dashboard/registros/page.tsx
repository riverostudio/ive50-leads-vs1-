
"use client";

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { LEADS } from '@/lib/data';
import type { Lead, Confidence } from '@/lib/types';
import { Bot, Check, CheckCircle2, ChevronDown, Circle, Filter, Gauge, Info, Link as LinkIcon, MapPin, Microscope, Phone, Search, ShieldCheck, Target, ThumbsDown, ThumbsUp, X, Zap } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export const IcpChecklistItem = ({ label, value, note }: { label: string, value: boolean | 'unknown', note?: string }) => {
  const statusConfig = {
    true: { icon: CheckCircle2, color: 'text-emerald-500', bgColor: 'bg-emerald-500/5', borderColor: 'border-emerald-500/20' },
    false: { icon: X, color: 'text-red-500', bgColor: 'bg-red-500/5', borderColor: 'border-red-500/20' },
    unknown: { icon: Info, color: 'text-amber-500', bgColor: 'bg-amber-500/5', borderColor: 'border-amber-500/20' }
  };
  const config = statusConfig[value.toString() as keyof typeof statusConfig];

  return (
    <div className={cn("flex items-center justify-between p-3 rounded-lg border", config.bgColor, config.borderColor)}>
      <div className="flex items-center gap-3">
        <config.icon className={cn("w-5 h-5", config.color)} />
        <div>
            <span className="text-sm font-medium text-foreground/90">{label}</span>
            {note && <p className="text-xs text-muted-foreground">{note}</p>}
        </div>
      </div>
    </div>
  );
}

export const EvidenceItem = ({ label, value }: { label: string, value: string | boolean | string[] | undefined }) => {
    if (!value || (Array.isArray(value) && value.length === 0)) return null;
    
    const displayValue = Array.isArray(value) ? value.join(', ') : typeof value === 'boolean' ? 'Sí' : value;

    return (
        <div className="flex justify-between items-center text-sm py-2 border-b border-border/50">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-medium text-foreground text-right">{displayValue}</span>
        </div>
    )
};

function RegistrosPageContent() {
  const searchParams = useSearchParams();
  const [allLeads] = useState<Lead[]>(LEADS);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  
  // Search and Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [scoreFilter, setScoreFilter] = useState('all');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');

  const filteredAndSortedLeads = useMemo(() => {
    let leads = allLeads.filter(lead => 
      lead.empresa.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (scoreFilter !== 'all') {
      leads = leads.filter(lead => lead.score >= parseInt(scoreFilter));
    }
    if (zoneFilter !== 'all') {
      leads = leads.filter(lead => lead.zona === zoneFilter);
    }
    if (stageFilter !== 'all') {
      leads = leads.filter(lead => lead.etapa === stageFilter);
    }
    
    // Default sort by score descending
    leads.sort((a, b) => b.score - a.score);

    return leads;
  }, [allLeads, searchTerm, scoreFilter, zoneFilter, stageFilter]);

  useEffect(() => {
    const selectedId = searchParams.get('id');
    if (selectedId) {
      const leadFromUrl = allLeads.find(l => l.id === selectedId);
      if (leadFromUrl) {
        setSelectedLead(leadFromUrl);
        return;
      }
    }
    
    if (filteredAndSortedLeads.length > 0) {
      if (!selectedLead || !filteredAndSortedLeads.some(l => l.id === selectedLead.id)) {
        setSelectedLead(filteredAndSortedLeads[0]);
      }
    } else {
      setSelectedLead(null);
    }
  }, [searchParams, filteredAndSortedLeads, allLeads, selectedLead]);

  const uniqueZones = useMemo(() => [...new Set(allLeads.map(l => l.zona))], [allLeads]);
  const uniqueStages = useMemo(() => [...new Set(allLeads.map(l => l.etapa))], [allLeads]);
  const uniqueSectors = useMemo(() => [...new Set(allLeads.map(l => l.sector))], [allLeads]);


  const ConfidenceBadge = ({ confidence }: { confidence: Confidence }) => {
    const config = {
      Alta: "bg-emerald-500/20 text-emerald-600",
      Media: "bg-amber-500/20 text-amber-600",
      Baja: "bg-red-500/20 text-red-500",
    };
    return <span className={cn("text-xs font-bold px-2 py-1 rounded-full", config[confidence])}>{confidence}</span>
  }

  return (
    <div className="flex flex-col h-[calc(100vh-140px)]">
      {/* Search and Filters */}
      <div className="pb-6">
        <div className="relative">
           <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
           <Input 
            placeholder="Buscar por nombre de empresa..." 
            className="pl-12 w-full h-14 text-lg bg-card border-border"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
           <Select value={scoreFilter} onValueChange={setScoreFilter}>
              <SelectTrigger className="w-full sm:w-[180px] bg-card">
                  <Filter className='w-4 h-4 mr-2 text-muted-foreground' />
                  <SelectValue placeholder="Filtrar por score..." />
              </SelectTrigger>
              <SelectContent>
                  <SelectItem value="all">Todos los Scores</SelectItem>
                  <SelectItem value="90">90+</SelectItem>
                  <SelectItem value="80">80+</SelectItem>
                  <SelectItem value="70">70+</SelectItem>
              </SelectContent>
           </Select>
           <Select value={zoneFilter} onValueChange={setZoneFilter}>
              <SelectTrigger className="w-full sm:w-[180px] bg-card">
                  <MapPin className='w-4 h-4 mr-2 text-muted-foreground' />
                  <SelectValue placeholder="Filtrar por zona..." />
              </SelectTrigger>
              <SelectContent>
                  <SelectItem value="all">Todas las Zonas</SelectItem>
                  {uniqueZones.map(zone => <SelectItem key={zone} value={zone}>{zone}</SelectItem>)}
              </SelectContent>
           </Select>
           <Select value={stageFilter} onValueChange={setStageFilter}>
              <SelectTrigger className="w-full sm:w-[180px] bg-card">
                  <Zap className='w-4 h-4 mr-2 text-muted-foreground' />
                  <SelectValue placeholder="Filtrar por etapa..." />
              </SelectTrigger>
              <SelectContent>
                  <SelectItem value="all">Todas las Etapas</SelectItem>
                  {uniqueStages.map(stage => <SelectItem key={stage} value={stage}>{stage}</SelectItem>)}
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
                className={cn(
                  'p-4 rounded-xl cursor-pointer border transition-all duration-200 group',
                  selectedLead?.id === lead.id
                    ? 'bg-primary/10 border-primary/50 shadow-lg shadow-primary/10'
                    : 'bg-card border-border hover:bg-card/90 hover:border-zinc-300 dark:hover:border-zinc-700'
                )}
              >
                <div className="flex justify-between items-start">
                  <h4 className={cn('font-bold text-base group-hover:text-primary', selectedLead?.id === lead.id ? 'text-primary' : 'text-foreground')}>{lead.empresa}</h4>
                  <span className={cn('text-lg font-bold', lead.score >= 90 ? 'text-emerald-500' : lead.score >= 75 ? 'text-amber-500' : 'text-muted-foreground')}>
                    {lead.score}
                  </span>
                </div>
                <a href={`https://${lead.web}`} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground hover:text-primary transition-colors">{lead.web}</a>
                <div className="text-xs text-muted-foreground mt-2">{lead.zona} - {lead.sector}</div>
                <div className="flex flex-wrap gap-1 mt-3">
                  {lead.señales.slice(0, 3).map((s, i) => (
                    <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-secondary border border-border text-muted-foreground">{s}</span>
                  ))}
                </div>
                <div className="text-right mt-2 text-xs font-medium text-primary">{lead.etapa}</div>
              </div>
            ))}
            {filteredAndSortedLeads.length === 0 && (
              <div className="text-center text-sm text-muted-foreground py-10">No se encontraron leads.</div>
            )}
          </div>
        </div>

        {/* Detail */}
        <div className="lg:col-span-8 h-full flex flex-col min-h-0">
          {selectedLead ? (
            <div className="bg-card border border-border rounded-2xl h-full flex flex-col overflow-hidden">
              {/* Decision Bar */}
              <div className="p-4 border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10 space-y-3">
                <div className='flex flex-wrap gap-2'>
                    <Button variant="outline" className="border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/10 text-emerald-600 flex-1"><ThumbsUp className="w-4 h-4 mr-2" /> Potencial (Llamar)</Button>
                    <Button variant="outline" className="border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10 text-amber-600 flex-1"><Microscope className="w-4 h-4 mr-2" /> Investigar</Button>
                    <Button variant="outline" className="border-red-500/30 bg-red-500/5 hover:bg-red-500/10 text-red-500 flex-1"><ThumbsDown className="w-4 h-4 mr-2" /> No encaja</Button>
                </div>
                <div className='flex justify-between items-center bg-secondary p-2 rounded-lg'>
                  <p className='text-sm text-muted-foreground'>Razón Principal: <span className='font-medium text-foreground'>{selectedLead.decision?.razon}</span></p>
                  <ConfidenceBadge confidence={selectedLead.decision?.confianza || 'Media'} />
                </div>
              </div>

              <div className="p-6 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
                {/* Executive Summary */}
                <div className='space-y-4'>
                    <h3 className="font-semibold text-lg flex items-center gap-2"><Info className="w-5 h-5 text-primary" /> Resumen Ejecutivo</h3>
                    <p className="text-sm text-muted-foreground">{selectedLead.resumen.que_hace}</p>
                    <ul className="space-y-2 text-sm">
                        <li className='flex items-start gap-2'><CheckCircle2 className="w-4 h-4 text-emerald-500 mt-1 shrink-0" /><div><span className='font-semibold'>Por qué encaja:</span> {selectedLead.resumen.por_que_encaja}</div></li>
                        <li className='flex items-start gap-2'><X className="w-4 h-4 text-red-500 mt-1 shrink-0" /><div><span className='font-semibold'>Riesgos/Dudas:</span> {selectedLead.resumen.riesgos}</div></li>
                    </ul>
                </div>
                <hr className='border-border' />
                {/* ICP Fit */}
                <div className='space-y-4'>
                  <h3 className="font-semibold text-lg flex items-center gap-2"><Target className="w-5 h-5 text-primary" /> ICP Fit (Exigencias)</h3>
                  <div className="space-y-2">
                    <IcpChecklistItem label="Ubicación Madrid (Operativa)" value={selectedLead.icpFit.madrid_operativo} />
                    <IcpChecklistItem label="Actividad Internacional" value={selectedLead.icpFit.internacional} />
                    <IcpChecklistItem label="Formato Parcel (<25kg)" value={selectedLead.icpFit.parcel_fit} note="Excluye freight/pallets" />
                    <IcpChecklistItem label="Volumen >50/día (Estimado)" value={selectedLead.icpFit.volumen_estimado} />
                    <IcpChecklistItem label="Mercancía Permitida" value={!selectedLead.icpFit.exclusiones_detectadas} note="Excluye DGR, frío, pesado" />
                    <IcpChecklistItem label="No es 'Gigante Obvio'" value={!selectedLead.icpFit.gigante_obvio} />
                  </div>
                </div>
                <hr className='border-border' />
                {/* Evidencias */}
                <div className='space-y-4'>
                    <h3 className="font-semibold text-lg flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-primary" /> Evidencias (Huella Digital)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 p-4 bg-secondary/50 rounded-lg border">
                        <EvidenceItem label="Plataforma E-commerce" value={selectedLead.evidencias.stack_ecommerce} />
                        <EvidenceItem label="Idiomas Web" value={selectedLead.evidencias.idiomas} />
                        <EvidenceItem label="Página de Envíos" value={selectedLead.evidencias.shipping_page} />
                        <EvidenceItem label="Página de Devoluciones" value={selectedLead.evidencias.returns_page} />
                        <EvidenceItem label="Ofrece Tracking" value={selectedLead.evidencias.tracking} />
                        <EvidenceItem label="Señales de Almacén/Jobs" value={selectedLead.evidencias.señales_almacen} />
                        <EvidenceItem label="Partner 3PL/Fulfillment" value={selectedLead.evidencias.partner_3pl} />
                    </div>
                </div>
                <hr className='border-border' />
                {/* Logística Estimada */}
                <div className='space-y-4'>
                    <h3 className="font-semibold text-lg flex items-center gap-2"><Gauge className="w-5 h-5 text-primary" /> Logística Estimada</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 p-4 bg-secondary/50 rounded-lg border">
                        <EvidenceItem label="Rango de Envíos/Día" value={selectedLead.logistica.volumen_estimado_tier} />
                        <EvidenceItem label="Tipo de Cliente" value={selectedLead.logistica.tipo_cliente} />
                        <EvidenceItem label="Destino Principal" value={selectedLead.logistica.destino_probable} />
                        <EvidenceItem label="Tipo de Producto" value={selectedLead.logistica.producto_probable} />
                        <EvidenceItem label="Red Flags Logísticas" value={selectedLead.logistica.red_flags} />
                    </div>
                </div>
                <hr className='border-border' />
                {/* Call Prep */}
                 <div className='space-y-4'>
                    <h3 className="font-semibold text-lg flex items-center gap-2"><Phone className="w-5 h-5 text-primary" /> Contacto y Guion de Llamada</h3>
                    <div className="p-4 bg-secondary/50 rounded-lg border space-y-4">
                        <div className="flex flex-wrap gap-4 text-sm">
                            <a href={`https://${selectedLead.web}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-primary hover:underline"><LinkIcon className="w-4 h-4"/> {selectedLead.web}</a>
                            {selectedLead.callPrep.linkedin_empresa && <a href={selectedLead.callPrep.linkedin_empresa} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-primary hover:underline"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z"></path></svg> LinkedIn</a>}
                            <span className="flex items-center gap-2"><MapPin className="w-4 h-4"/> {selectedLead.direccion}</span>
                        </div>
                        <div className="text-sm">
                            <p className="text-muted-foreground">Posible Contacto Objetivo:</p>
                            <p className="font-semibold text-foreground">{selectedLead.callPrep.contacto_sugerido}</p>
                        </div>
                        <div className="p-4 bg-background rounded-lg border border-dashed border-primary/50">
                            <h5 className='font-semibold text-primary mb-2'>Guion de Llamada Rápido</h5>
                            <p className='text-sm text-foreground/90'>{selectedLead.callPrep.guion}</p>
                        </div>
                    </div>
                 </div>

              </div>
            </div>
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

export default function RegistrosPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <RegistrosPageContent />
    </Suspense>
  );
}
