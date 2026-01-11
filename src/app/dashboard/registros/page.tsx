
"use client";

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { LEADS } from '@/lib/data';
import type { Lead, Confidence, Etapa } from '@/lib/types';
import { Bot, Check, CheckCircle2, ChevronDown, Circle, Filter, Gauge, Info, Link as LinkIcon, MapPin, Microscope, Phone, Search, ShieldCheck, Target, ThumbsDown, ThumbsUp, X, Zap, Globe, ShoppingCart, Package, Users, AlertTriangle, MoveRight, CheckCircle, Car, Clock, Loader2, Route } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { getDistanceMatrix } from '../actions';


// --- Re-usable Components (from previous version, may need adjustment) ---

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

const EvidenceGridItem = ({ icon: Icon, label, value }: { icon: React.ElementType, label: string, value: string | boolean | string[] | undefined }) => {
    if (!value || (Array.isArray(value) && value.length === 0)) return null;
    const displayValue = Array.isArray(value) ? value.join(', ') : typeof value === 'boolean' ? 'Sí' : value;
    
    return (
        <div className="flex items-start gap-3 bg-secondary/50 p-3 rounded-lg">
            <Icon className="w-5 h-5 text-primary mt-1 shrink-0" />
            <div>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="text-sm font-semibold text-foreground">{displayValue}</p>
            </div>
        </div>
    )
};


// --- New/Redesigned Components ---

const StatusIndicator = ({ etapa }: { etapa: Etapa }) => {
    const config: Record<Etapa, string> = {
        "Nuevo": "bg-cyan-500",
        "Investigando": "bg-amber-500",
        "Contactado": "bg-blue-500",
        "Reunión": "bg-purple-500",
        "Oportunidad": "bg-emerald-500",
        "Descartado": "bg-zinc-500",
    };
    const color = config[etapa] || 'bg-zinc-400';
    return <div className={cn("w-3 h-3 rounded-full", color, (etapa === 'Nuevo' || etapa === 'Investigando') && 'animate-pulse')}></div>;
};

const ConfidenceBadge = ({ confidence }: { confidence: Confidence }) => {
    const config = {
      Alta: "bg-emerald-500/20 text-emerald-600",
      Media: "bg-amber-500/20 text-amber-600",
      Baja: "bg-red-500/20 text-red-500",
    };
    return <span className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded-full", config[confidence])}>{confidence}</span>
};

const KpiCard = ({ icon: Icon, title, value, subValue, children }: { icon: React.ElementType, title: string, value?: string, subValue?: string, children?: React.ReactNode }) => (
    <div className="bg-secondary/40 border border-border/80 rounded-xl p-4 flex flex-col justify-between h-full">
        <div className="flex items-center gap-2 text-muted-foreground">
            <Icon className="w-4 h-4" />
            <span className="text-xs font-medium">{title}</span>
        </div>
        {children ? (
             <div className="flex items-end h-full">{children}</div>
        ) : (
            <div>
                <p className="text-lg font-bold text-foreground truncate">{value}</p>
                {subValue && <p className="text-xs text-muted-foreground">{subValue}</p>}
            </div>
        )}
    </div>
);


function RegistrosPageContent() {
  const searchParams = useSearchParams();
  const [allLeads] = useState<Lead[]>(LEADS);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [scoreFilter, setScoreFilter] = useState('all');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');

  type DistanceInfo = { distance: string; duration: string };
  const [distanceInfo, setDistanceInfo] = useState<DistanceInfo | null>(null);
  const [isLoadingDistance, setIsLoadingDistance] = useState(false);

  const filteredAndSortedLeads = useMemo(() => {
    let leads = allLeads.filter(lead => 
      lead.empresa.toLowerCase().includes(searchTerm.toLowerCase())
    );
    if (scoreFilter !== 'all') leads = leads.filter(lead => lead.score >= parseInt(scoreFilter));
    if (zoneFilter !== 'all') leads = leads.filter(lead => lead.zona === zoneFilter);
    if (stageFilter !== 'all') leads = leads.filter(lead => lead.etapa === stageFilter);
    
    leads.sort((a, b) => b.score - a.score);
    return leads;
  }, [allLeads, searchTerm, scoreFilter, zoneFilter, stageFilter]);

  useEffect(() => {
    const selectedId = searchParams.get('id');
    const currentLeadId = selectedLead?.id;

    let leadToSelect: Lead | null = null;
    
    if (selectedId) {
      leadToSelect = allLeads.find(l => l.id === selectedId) || null;
    } else if (filteredAndSortedLeads.length > 0) {
      if (!currentLeadId || !filteredAndSortedLeads.some(l => l.id === currentLeadId)) {
        leadToSelect = filteredAndSortedLeads[0];
      } else {
        leadToSelect = selectedLead;
      }
    }

    setSelectedLead(leadToSelect);
    
  }, [searchParams, filteredAndSortedLeads, allLeads, selectedLead?.id]);


  useEffect(() => {
    if (selectedLead) {
        const fetchDistance = async () => {
            setIsLoadingDistance(true);
            setDistanceInfo(null);
            const result = await getDistanceMatrix(selectedLead.coordenadas);
            if (result.data) {
                setDistanceInfo(result.data);
            }
            setIsLoadingDistance(false);
        };
        fetchDistance();
    }
  }, [selectedLead]);


  const uniqueZones = useMemo(() => [...new Set(allLeads.map(l => l.zona))], [allLeads]);
  const uniqueStages = useMemo(() => [...new Set(allLeads.map(l => l.etapa))], [allLeads]);
  
  const getIconForPlatform = (platform?: string) => {
    switch(platform) {
        case 'Shopify':
        case 'Shopify Plus':
            return <ShoppingCart className="w-4 h-4 text-emerald-500" />;
        default:
            return <Globe className="w-4 h-4 text-blue-500" />;
    }
  }


  return (
    <div className="flex flex-col h-full">
      {/* Search and Filters */}
      <div className="pb-6">
        <div className="relative">
           <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
           <Input 
            placeholder="Buscar por nombre de empresa..." 
            className="pl-12 w-full h-12 text-md bg-card border-border"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
           <Select value={scoreFilter} onValueChange={setScoreFilter}>
              <SelectTrigger className="w-full sm:w-auto flex-1 bg-card text-xs h-9">
                  <Gauge className='w-3 h-3 mr-2 text-muted-foreground' />
                  <SelectValue placeholder="Score..." />
              </SelectTrigger>
              <SelectContent>
                  <SelectItem value="all">Todos los Scores</SelectItem>
                  <SelectItem value="90">90+</SelectItem>
                  <SelectItem value="80">80+</SelectItem>
              </SelectContent>
           </Select>
           <Select value={zoneFilter} onValueChange={setZoneFilter}>
              <SelectTrigger className="w-full sm:w-auto flex-1 bg-card text-xs h-9">
                  <MapPin className='w-3 h-3 mr-2 text-muted-foreground' />
                  <SelectValue placeholder="Zona..." />
              </SelectTrigger>
              <SelectContent>
                  <SelectItem value="all">Todas las Zonas</SelectItem>
                  {uniqueZones.map(zone => <SelectItem key={zone} value={zone}>{zone}</SelectItem>)}
              </SelectContent>
           </Select>
           <Select value={stageFilter} onValueChange={setStageFilter}>
              <SelectTrigger className="w-full sm:w-auto flex-1 bg-card text-xs h-9">
                  <Zap className='w-3 h-3 mr-2 text-muted-foreground' />
                  <SelectValue placeholder="Etapa..." />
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
          <div className="overflow-y-auto pr-2 custom-scrollbar space-y-2">
            {filteredAndSortedLeads.map((lead) => (
              <div
                key={lead.id}
                onClick={() => setSelectedLead(lead)}
                className={cn(
                  'p-3 rounded-xl cursor-pointer border transition-all duration-200 group',
                  selectedLead?.id === lead.id
                    ? 'bg-primary/10 border-primary/50 shadow-md shadow-primary/10'
                    : 'bg-card border-border hover:bg-card/90 hover:border-zinc-300 dark:hover:border-zinc-700'
                )}
              >
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <StatusIndicator etapa={lead.etapa} />
                    <h4 className={cn('font-bold text-base group-hover:text-primary', selectedLead?.id === lead.id ? 'text-primary' : 'text-foreground')}>{lead.empresa}</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn('text-lg font-bold', lead.score >= 90 ? 'text-emerald-500' : lead.score >= 75 ? 'text-amber-500' : 'text-muted-foreground')}>
                        {lead.score}
                    </span>
                    <ConfidenceBadge confidence={lead.decision?.confianza || 'Media'} />
                  </div>
                </div>
                
                <p className="text-xs text-muted-foreground italic my-2 truncate">"{lead.decision?.razon}"</p>

                <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3 text-muted-foreground">
                        <div className="flex items-center gap-1" title="Actividad Internacional">
                            <Globe className="w-4 h-4 text-sky-500"/>
                            <span>{lead.icpFit.internacional ? 'Sí' : 'No'}</span>
                        </div>
                        <div className="flex items-center gap-1" title="Volumen Estimado">
                            <Package className="w-4 h-4 text-amber-500"/>
                            <span className="capitalize">{lead.logistica.volumen_estimado_tier.split('-')[0]}</span>
                        </div>
                        <div className="flex items-center gap-1" title="Plataforma E-commerce">
                           {getIconForPlatform(lead.evidencias.stack_ecommerce)}
                           <span className="max-w-[80px] truncate">{lead.evidencias.stack_ecommerce}</span>
                        </div>
                    </div>
                </div>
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
            <div className="bg-card border border-border rounded-2xl h-full flex flex-col">
              {/* Decision Bar */}
              <div className="p-4 border-b border-border bg-card/80">
                <div className='flex flex-wrap gap-2'>
                    <Button className="border-emerald-600 bg-emerald-500 hover:bg-emerald-600 text-white flex-1 font-bold shadow-lg shadow-emerald-500/20"><Phone className="w-4 h-4 mr-2" /> Llamar</Button>
                    <Button variant="outline" className="border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10 text-amber-600 flex-1"><Microscope className="w-4 h-4 mr-2" /> Investigar</Button>
                    <Button variant="outline" className="border-red-500/30 bg-red-500/5 hover:bg-red-500/10 text-red-500 flex-1"><ThumbsDown className="w-4 h-4 mr-2" /> No encaja</Button>
                </div>
                <div className='p-3 rounded-lg bg-secondary/60 grid grid-cols-1 md:grid-cols-3 gap-2 text-sm mt-3'>
                   <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" className="flex items-center justify-start gap-2 text-left h-auto">
                            <CheckCircle className="w-5 h-5 text-emerald-500"/>
                            <div className='overflow-hidden'>
                                <span className='font-semibold text-foreground'>Encaja</span>
                                <p className="text-xs text-muted-foreground text-left truncate">{selectedLead.resumen.por_que_encaja}</p>
                            </div>
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle className="flex items-center gap-2"><CheckCircle className="w-6 h-6 text-emerald-500"/>Motivo de Encaje</AlertDialogTitle>
                          <AlertDialogDescription className="pt-2 text-base text-foreground/80">
                            {selectedLead.resumen.por_que_encaja}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogAction>Entendido</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                    
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" className="flex items-center justify-start gap-2 text-left h-auto">
                            <AlertTriangle className="w-5 h-5 text-amber-500"/>
                             <div className='overflow-hidden'>
                                <span className='font-semibold text-foreground'>Riesgo</span>
                                <p className="text-xs text-muted-foreground text-left truncate">{selectedLead.resumen.riesgos}</p>
                            </div>
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle className="flex items-center gap-2"><AlertTriangle className="w-6 h-6 text-amber-500"/>Riesgo Detectado</AlertDialogTitle>
                          <AlertDialogDescription className="pt-2 text-base text-foreground/80">
                            {selectedLead.resumen.riesgos}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogAction>Entendido</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" className="flex items-center justify-start gap-2 text-left h-auto">
                            <MoveRight className="w-5 h-5 text-sky-500"/>
                             <div className='overflow-hidden'>
                                <span className='font-semibold text-foreground'>Acción Rápida</span>
                                <p className="text-xs text-muted-foreground text-left truncate">{selectedLead.callPrep.guion}</p>
                            </div>
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle className="flex items-center gap-2"><MoveRight className="w-6 h-6 text-sky-500"/>Siguiente Acción Recomendada</AlertDialogTitle>
                          <AlertDialogDescription className="pt-2 text-base text-foreground/80">
                            {selectedLead.callPrep.guion}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                           <Button asChild variant="secondary">
                            <a href={`https://www.linkedin.com/search/results/people/?keywords=${selectedLead.empresa}`} target="_blank" rel="noopener noreferrer">
                                Buscar en LinkedIn
                            </a>
                           </Button>
                           <AlertDialogAction>Cerrar</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                </div>
              </div>

              <div className="p-6 space-y-6 overflow-y-auto flex-1 custom-scrollbar">
                
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <KpiCard icon={Globe} title="Internacional" value={selectedLead.decision?.confianza || 'Media'} subValue={selectedLead.logistica.destino_probable} />
                    <KpiCard icon={Package} title="Volumen Estimado" value={selectedLead.logistica.volumen_estimado_tier} subValue="envíos/día" />
                    <KpiCard icon={ShoppingCart} title="Plataforma" value={selectedLead.evidencias.stack_ecommerce || 'N/A'} subValue={selectedLead.logistica.tipo_cliente} />
                    <KpiCard icon={Route} title="Ruta">
                      {isLoadingDistance ? (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Calculando...</span>
                          </div>
                      ) : distanceInfo ? (
                          <div className='space-y-1'>
                             <p className="text-lg font-bold text-foreground truncate">{distanceInfo.duration}</p>
                             <p className="text-xs text-muted-foreground">{distanceInfo.distance}</p>
                          </div>
                      ) : (
                          <div className="text-sm text-muted-foreground">-</div>
                      )}
                    </KpiCard>
                </div>
                
                <Accordion type="multiple" defaultValue={['evidencias', 'contacto']} className="w-full space-y-4">
                    <AccordionItem value="evidencias" className='bg-secondary/30 rounded-xl border-b-0'>
                        <AccordionTrigger className='p-4 font-semibold text-base hover:no-underline'><div className='flex items-center gap-2'><ShieldCheck className="w-5 h-5 text-primary" /> Evidencias (Huella Digital)</div></AccordionTrigger>
                        <AccordionContent className='px-4 pb-4'>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                <EvidenceGridItem icon={Globe} label="Idiomas Web" value={selectedLead.evidencias.idiomas} />
                                <EvidenceGridItem icon={MapPin} label="Página de Envíos" value={selectedLead.evidencias.shipping_page} />
                                <EvidenceGridItem icon={Package} label="Ofrece Tracking" value={selectedLead.evidencias.tracking} />
                                <EvidenceGridItem icon={Users} label="Señales de Almacén/Jobs" value={selectedLead.evidencias.señales_almacen} />
                                <EvidenceGridItem icon={Bot} label="Partner 3PL/Fulfillment" value={selectedLead.evidencias.partner_3pl} />
                            </div>
                        </AccordionContent>
                    </AccordionItem>

                    <AccordionItem value="contacto" className='bg-secondary/30 rounded-xl border-b-0'>
                        <AccordionTrigger className='p-4 font-semibold text-base hover:no-underline'><div className='flex items-center gap-2'><Phone className="w-5 h-5 text-primary" /> Contacto y Guion de Llamada</div></AccordionTrigger>
                        <AccordionContent className='px-4 pb-4 space-y-4'>
                            <div className="flex flex-wrap gap-2">
                                 <Button size="sm" asChild variant="outline">
                                    <a href={`https://${selectedLead.web}`} target="_blank" rel="noopener noreferrer"><LinkIcon className="w-4 h-4 mr-2"/> {selectedLead.web}</a>
                                </Button>
                                {selectedLead.callPrep.linkedin_empresa && <Button size="sm" asChild variant="outline">
                                    <a href={selectedLead.callPrep.linkedin_empresa} target="_blank" rel="noopener noreferrer"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className='mr-2'><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z"></path></svg> LinkedIn</a>
                                </Button>}
                                <Button size="sm" variant="outline"><MapPin className="w-4 h-4 mr-2"/> {selectedLead.direccion}</Button>
                            </div>
                            <div className="text-sm p-3 bg-background/50 rounded-lg">
                                <p className="text-muted-foreground">Posible Contacto Objetivo:</p>
                                <p className="font-semibold text-foreground">{selectedLead.callPrep.contacto_sugerido}</p>
                            </div>
                             <div className="p-4 bg-background/50 rounded-lg border border-dashed border-primary/50">
                                <h5 className='font-semibold text-primary mb-2'>Guion de Llamada Rápido</h5>
                                <p className='text-sm text-foreground/90'>{selectedLead.callPrep.guion}</p>
                                <Button size="sm" variant="ghost" className="mt-2 w-full justify-start text-muted-foreground">Copiar guion</Button>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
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
    <Suspense fallback={<div className="h-full flex items-center justify-center"><p>Cargando registros...</p></div>}>
      <RegistrosPageContent />
    </Suspense>
  );
}

    