
"use client";

import React, { useState } from "react";
import { useRouter } from 'next/navigation';
import { Search, PlusCircle, X, Telescope, CheckCircle, MoreHorizontal } from "lucide-react";
import type { AiSearchForLeadsOutput, Lead as AiLead } from "@/ai/flows/ai-search-for-leads";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { SearchBar } from "@/components/ui/search-bar";
import { collection, doc, setDoc } from "firebase/firestore";
import { useFirestore } from "@/firebase";
import { v4 as uuidv4 } from 'uuid';
import type { Lead, Etapa } from '@/lib/types';
import { useToast } from "@/hooks/use-toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ETAPAS } from "@/lib/data";
import { useSearch } from "@/hooks/use-search-store";
import { motion } from "framer-motion";
import { SearchBackground } from "@/components/ui/search-background";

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
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground">
                            <MoreHorizontal className="h-4 h-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        {ETAPAS.map((etapa) => (
                            <DropdownMenuItem key={etapa} onClick={(e) => {e.stopPropagation(); onUpdateStage(lead, etapa);}}>
                                {etapa}
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
    )
}

export default function SearchPage() {
    const { isSearching, searchResult, searchError, startSearch, setSearchResult } = useSearch();
    const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
    const { toast } = useToast();
    const [query, setQuery] = useState("");
    const router = useRouter();
    
    const firestore = useFirestore();

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (!query || isSearching) return;
        startSearch(query);
        router.push('/dashboard/search/loading');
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

        const updatedLeads = searchResult.leads.map(l => 
            (l as unknown as Lead).id === updatedLead.id 
            ? { ...l, etapa: newStage } 
            : l
        ) as AiLead[];

        setSearchResult({ leads: updatedLeads });
        
        toast({
            title: "Etapa actualizada",
            description: `La etapa de ${updatedLead.empresa} se ha cambiado a ${newStage}. Se guardará en Firestore al guardar el lead.`
        });
    }
    
    const hasOutput = !isSearching && (!!searchResult || !!searchError);

    return (
        <div className="flex-1 flex flex-col relative isolate overflow-hidden">
            <SearchBackground />
            
            {hasOutput ? (
                <div className="relative z-10 flex-1 flex flex-col">
                    <div className="p-4 sm:p-6 md:p-8">
                        <SearchBar 
                            value={query}
                            onChange={setQuery}
                            onSubmit={handleSearch}
                            placeholder='Ej: "Marcas de cosmética vegana que vendan en Reino Unido"'
                        />
                    </div>
                    <div className="flex-1 overflow-y-auto px-4 sm:px-6 md:px-8 pb-8">
                        {searchError && (
                            <div className="bg-red-500/10 border border-red-500/20 text-red-600 rounded-2xl p-6 text-center">
                                <h3 className="font-bold">Error en el Escaneo</h3>
                                <p className="text-sm">{searchError}</p>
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
                                        <p className="text-muted-foreground mt-2">Prueba con una consulta más amplia.</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: 'easeOut' }}
                        className="w-full max-w-4xl mx-auto text-center space-y-6"
                    >
                         <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-foreground to-foreground/70">
                           Explorador Inteligente
                        </h1>
                        <SearchBar 
                            value={query}
                            onChange={setQuery}
                            onSubmit={handleSearch}
                            placeholder='Ej: "Marcas de cosmética vegana que vendan en Reino Unido"'
                        />
                    </motion.div>
                </div>
            )}
            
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
    

    