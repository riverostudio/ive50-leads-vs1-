
"use client";

import React, { useState, useTransition, useEffect } from "react";
import { Search, Loader2, Cpu, ArrowRight, PlusCircle, X, Zap, Telescope, ShieldCheck, Phone, Bot, Check, Filter, CheckCircle, ChevronDown, Sparkles, MoreHorizontal, ChevronLeft } from "lucide-react";
import { runAiSearch } from "./actions";
import type { AiSearchForLeadsOutput, Lead as AiLead } from "@/ai/flows/ai-search-for-leads";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { SearchBar } from "@/components/ui/search-bar";
import { addDocumentNonBlocking } from "@/firebase/non-blocking-updates";
import { collection, doc, setDoc } from "firebase/firestore";
import { useFirestore } from "@/firebase";
import { v4 as uuidv4 } from 'uuid';
import type { Lead, Etapa } from '@/lib/types';
import { useToast } from "@/hooks/use-toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ETAPAS } from "@/lib/data";
import { useIsMobile } from "@/hooks/use-mobile";
import { BackgroundPaths } from "@/components/ui/background-paths";
import { AiLoader } from "@/components/ui/ai-loader";

const SearchPresetChip = ({ label, group, selected, onClick }: { label: string, group: string, selected: boolean, onClick: (group: string, label: string) => void }) => (
    <button
        onClick={() => onClick(group, label)}
        className={cn(
            "px-3 py-1.5 md:px-4 md:py-2 text-xs md:text-sm font-semibold rounded-full border transition-all duration-200",
            selected
                ? "bg-primary/10 border-primary/50 text-primary shadow-md shadow-primary/10"
                : "bg-secondary/50 border-border text-muted-foreground hover:bg-secondary hover:text-foreground"
        )}
    >
        {label}
    </button>
);

const IcpFilterItem = ({ id, label, checked, onCheckedChange }: { id: string, label: string, checked: boolean, onCheckedChange: (checked: boolean) => void }) => (
    <div className="flex items-center space-x-3 bg-secondary/30 p-3 rounded-lg">
        <Checkbox id={id} checked={checked} onCheckedChange={onCheckedChange} />
        <label htmlFor={id} className="text-sm font-medium leading-none text-foreground/80 peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
            {label}
        </label>
    </div>
);

const SourceItem = ({ icon: Icon, title, description }: { icon: React.ElementType, title: string, description: string }) => (
    <div className="flex items-start gap-3 p-3 bg-secondary/30 rounded-lg">
        <Icon className="w-5 h-5 text-primary mt-1 shrink-0" />
        <div>
            <p className="font-semibold text-foreground/90">{title}</p>
            <p className="text-xs text-muted-foreground">{description}</p>
        </div>
    </div>
);


const StageSelector = ({ lead, onUpdateStage, children }: { lead: Lead, onUpdateStage: (lead: Lead, newStage: Etapa) => void, children?: React.ReactNode }) => {
    const handleSelectStage = (etapa: Etapa) => {
        onUpdateStage(lead, etapa);
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                {children}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {ETAPAS.map((etapa) => (
                    <DropdownMenuItem key={etapa} onClick={(e) => {e.stopPropagation(); handleSelectStage(etapa);}}>
                        {etapa}
                        {lead.etapa === etapa && <Check className="w-4 h-4 ml-auto" />}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
};


const ResultCard = ({ lead, onSelect, onSave, onUpdateStage }: { lead: Lead, onSelect: (lead: Lead) => void, onSave: (lead: Lead) => void, onUpdateStage: (lead: Lead, newStage: Etapa) => void }) => {
    const [isSaved, setIsSaved] = useState(false);
    
    const handleSave = (e: React.MouseEvent) => {
        e.stopPropagation();
        onSave(lead);
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 2000);
    }

    const scoreColor = lead.score && lead.score >= 90 ? 'text-emerald-500' : lead.score && lead.score >= 80 ? 'text-amber-500' : 'text-muted-foreground';

    return (
        <div onClick={() => onSelect(lead)} className="bg-card border border-border rounded-2xl p-4 cursor-pointer transition-all duration-300 hover:shadow-xl hover:border-primary/50 hover:-translate-y-1 group relative">
            <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                    <h4 className="font-bold text-lg text-foreground">{lead.empresa}</h4>
                    <a href={`https://${lead.web}`} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline truncate">{lead.web}</a>
                    <p className="text-xs text-muted-foreground mt-1">{lead.zona} - {lead.sector}</p>
                </div>
                <div className={cn("text-2xl font-bold text-right", scoreColor)}>{lead.score || 'N/A'}</div>
            </div>
            <p className="text-sm text-muted-foreground italic mt-3 border-l-2 border-primary/50 pl-2">"{lead.analisisIA}"</p>
            <div className="flex flex-wrap gap-1.5 mt-3">
                {lead.señales.slice(0, 3).map((s, i) => (
                    <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-secondary border border-border text-muted-foreground font-mono">{s}</span>
                ))}
            </div>
            <div className="flex items-center gap-2 mt-4">
                <Button size="sm" onClick={handleSave} disabled={isSaved} className="flex-1 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border border-emerald-500/20">
                    {isSaved ? <CheckCircle className="w-4 h-4 mr-2" /> : <PlusCircle className="w-4 h-4 mr-2" />}
                    {isSaved ? "Guardado" : "Guardar Lead"}
                </Button>
                 <Button size="sm" variant="outline" className="flex-1">
                    <Telescope className="w-4 h-4 mr-2" /> Investigar
                </Button>
                <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-red-500 hover:bg-red-500/10">
                    <X className="w-4 h-4" />
                </Button>
            </div>
             <div className='absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity' onClick={(e) => e.stopPropagation()}>
                <StageSelector lead={lead} onUpdateStage={onUpdateStage}>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground">
                        <MoreHorizontal className="h-4 h-4" />
                    </Button>
                </StageSelector>
            </div>
        </div>
    )
}

export default function SearchPage() {
    const [isPending, startTransition] = useTransition();
    const [searchResult, setSearchResult] = useState<AiSearchForLeadsOutput | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
    const { toast } = useToast();
    const [query, setQuery] = useState("");
    
    const firestore = useFirestore();

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (!query || isPending) return;

        setSearchResult(null);
        setError(null);

        startTransition(async () => {
            const result = await runAiSearch(query);
            if (result.data) {
                setSearchResult(result.data);
            } else if (result.error) {
                setError(`Error en el análisis: ${result.error}`);
            }
        });
    };

    const handleSaveLead = (leadToSave: AiLead) => {
        const leadsCollection = collection(firestore, 'leads');
        
        const newLead: Lead = {
            id: uuidv4(),
            etapa: (leadToSave as any).etapa || 'Nuevo',
            empresa: leadToSave.empresa,
            web: leadToSave.web,
            zona: leadToSave.zona as any,
            sector: leadToSave.sector,
            score: leadToSave.score || 70,
            analisisIA: leadToSave.analisisIA,
            señales: leadToSave.señales,
            direccion: leadToSave.zona,
            coordenadas: { lat: 40.416775, lng: -3.703790 },
            decision: {
                razon: leadToSave.analisisIA,
                confianza: 'Media'
            },
            resumen: {
                que_hace: 'Análisis pendiente.',
                por_que_encaja: leadToSave.analisisIA,
                riesgos: 'Análisis pendiente.'
            },
            icpFit: {
                madrid_operativo: 'unknown',
                internacional: 'unknown',
                parcel_fit: 'unknown',
                volumen_estimado: 'unknown',
                exclusiones_detectadas: false,
                gigante_obvio: false,
            },
            evidencias: { shipping_page: false, returns_page: false, tracking: false, señales_almacen: false, partner_3pl: false },
            logistica: {
                volumen_estimado_tier: 'unknown',
                tipo_cliente: 'B2C',
                destino_probable: 'Análisis pendiente.',
                producto_probable: 'Análisis pendiente.',
            },
            callPrep: {
                contacto_sugerido: 'Análisis pendiente.',
                guion: 'Análisis pendiente.'
            },
            historial: [],
        };

        const leadDocRef = doc(leadsCollection, newLead.id);
        setDoc(leadDocRef, newLead);

        toast({
            title: "Lead Guardado",
            description: `${newLead.empresa} ha sido añadido a tus registros.`
        });
    }

    const handleUpdateStage = (updatedLead: Lead, newStage: Etapa) => {
        if (!searchResult) return;

        setSearchResult({
            ...searchResult,
            leads: searchResult.leads.map(l => (l as unknown as Lead).id === updatedLead.id ? { ...l, etapa: newStage } : l) as AiLead[]
        });
        
        toast({
            title: "Etapa actualizada",
            description: `La etapa de ${updatedLead.empresa} se ha cambiado a ${newStage}. Se guardará en Firestore al guardar el lead.`
        });
    }

    return (
        <div className="relative w-full h-full">
            <BackgroundPaths />

            <div className="relative z-10 flex flex-col items-center justify-center w-full h-full p-4">

                <div className="w-full max-w-4xl mx-auto text-center space-y-4">
                    <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-foreground to-foreground/70">
                        Explorador Inteligente
                    </h1>
                     <SearchBar 
                        value={query}
                        onChange={setQuery}
                        onSubmit={handleSearch}
                        placeholder='Ej: "Marcas de cosmética vegana que vendan en Reino Unido"'
                    />
                </div>
            
                {isPending && (
                    <div className="absolute inset-0 z-20 bg-background/80 backdrop-blur-sm flex items-center justify-center">
                        <AiLoader />
                    </div>
                )}
                
                {/* Results Area */}
                 {(!isPending && (searchResult || error)) && (
                    <div className="max-w-6xl w-full mx-auto space-y-6 md:space-y-8 px-4 py-12">
                        {error && (
                            <div className="bg-red-500/10 border border-red-500/20 text-red-600 rounded-2xl p-6 text-center">
                                <h3 className="font-bold">Error en el Escaneo</h3>
                                <p className="text-sm">{error}</p>
                            </div>
                        )}

                        {searchResult && (
                            <div className="animate-in fade-in duration-500">
                                <h2 className="text-2xl font-bold mb-4 text-foreground">Resultados del Escaneo</h2>
                                {searchResult.leads.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {searchResult.leads.map((lead, index) => (
                                            <ResultCard key={index} lead={lead as unknown as Lead} onSelect={setSelectedLead} onSave={handleSaveLead} onUpdateStage={handleUpdateStage} />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-10 bg-card/80 backdrop-blur-sm border rounded-2xl">
                                        <p className="font-semibold text-lg">No se encontraron resultados</p>
                                        <p className="text-muted-foreground mt-2">Prueba con una consulta más amplia o ajusta los filtros.</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
            
            <Sheet open={!!selectedLead} onOpenChange={(open) => !open && setSelectedLead(null)}>
                <SheetContent className="w-full sm:max-w-xl p-0">
                    {selectedLead && (
                       <div className="h-full flex flex-col">
                            <SheetHeader className='p-6 border-b'>
                                <SheetTitle className="text-xl font-bold">{selectedLead.empresa}</SheetTitle>
                                <a href={`https://${selectedLead.web}`} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">{selectedLead.web}</a>
                            </SheetHeader>
                             <div className="flex-1 overflow-y-auto p-6 space-y-6">
                                <p className="italic text-muted-foreground">{selectedLead.analisisIA}</p>
                                <div>
                                    <h4 className="font-semibold mb-2">Señales Detectadas</h4>
                                    <div className="flex flex-wrap gap-2">
                                    {selectedLead.señales.map((s, i) => (
                                        <span key={i} className="text-xs px-2 py-1 rounded bg-secondary border border-border text-foreground font-mono">{s}</span>
                                    ))}
                                    </div>
                                </div>
                                <div>
                                    <h4 className="font-semibold mb-2">Guion de Llamada Rápido</h4>
                                    <p className="text-sm bg-secondary/50 p-3 rounded-lg border">"Hola, veo que [mencionar señal principal, ej: tenéis una fuerte presencia con Shopify]. Nos especializamos en optimizar la logística para empresas como la vuestra. ¿Cómo gestionáis actualmente vuestros envíos internacionales?"</p>
                                </div>
                                <div>
                                    <h4 className="font-semibold mb-2">Notas</h4>
                                    <textarea className="w-full bg-secondary/50 border-border rounded-lg p-2 text-sm" rows={4} placeholder="Añadir notas..."></textarea>
                                </div>
                            </div>
                             <div className="p-6 border-t mt-auto bg-card flex gap-2">
                                <Button className="flex-1" onClick={() => { if(selectedLead) handleSaveLead(selectedLead); setSelectedLead(null); }}><PlusCircle className="w-4 h-4 mr-2" /> Guardar y Cerrar</Button>
                                <Button variant="outline" onClick={() => setSelectedLead(null)}>Cerrar</Button>
                             </div>
                       </div>
                    )}
                </SheetContent>
            </Sheet>

        </div>
    );
}

