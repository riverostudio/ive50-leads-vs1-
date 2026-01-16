
'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { SearchBar } from '@/components/ui/search-bar';
import { SearchBackground } from '@/components/ui/search-background';
import LoadingLines from '@/components/ui/loading-lines';
import { Bot, Zap, Sparkles, MapPin, Globe, ChevronRight, Save, CheckCircle, FileText, XCircle, Search as SearchIcon, Info, Phone, Star, Package, Building, AlertTriangle, Check, X } from 'lucide-react';
import { useSearch } from '@/hooks/use-search-store';
import type { Lead, ProspectCandidate, ProspectOutput, PreliminaryAnalysis } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { doc, setDoc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';

const Header = () => (
  <motion.div
    initial={{ opacity: 0, y: -20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5 }}
    className="text-center mb-8"
  >
    <div className="max-w-lg mx-auto text-center p-2 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-700 mb-8">
        <p><span className="font-bold">Nota:</span> Actualmente, la búsqueda inteligente está optimizada para la Comunidad de Madrid. Estamos trabajando para ampliarla a toda España próximamente.</p>
    </div>
    <h1 className="text-4xl md:text-5xl font-bold tracking-tighter text-foreground">
      Explorador Inteligente
    </h1>
    <p className='mt-2 text-muted-foreground max-w-xl mx-auto'>
        Describe el perfil de cliente ideal que buscas y la IA prospectará la web para encontrarlo.
    </p>
  </motion.div>
);

const CandidateCard = ({ candidate, onSelect, isSelected }: { candidate: ProspectCandidate, onSelect: () => void, isSelected: boolean }) => {
    
    const statusConfig = {
        'Cualificado': { color: 'emerald', text: 'Cualificado' },
        'Dudoso': { color: 'amber', text: 'Dudoso' },
        'Descartado': { color: 'zinc', text: 'Descartado' },
    };
    
    const currentStatus = statusConfig[candidate.status];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            onClick={onSelect}
            className={cn(
                "bg-card border-l-4 rounded-xl p-4 cursor-pointer transition-all duration-200 group relative shadow-md hover:shadow-lg hover:bg-secondary/50",
                `border-${currentStatus.color}-500`,
                isSelected && `bg-${currentStatus.color}-500/10 ring-2 ring-offset-2 ring-offset-background ring-${currentStatus.color}-500`
            )}
        >
            <div className="flex justify-between items-start mb-2">
                 <div className='flex-1 pr-4'>
                    <h3 className="font-bold text-lg text-foreground">{candidate.empresa}</h3>
                    <p className="text-sm text-muted-foreground italic mt-1 line-clamp-2">"{candidate.analysis.why_this_lead}"</p>
                </div>
                <div className='text-right'>
                    <span className={cn('font-bold text-2xl', `text-${currentStatus.color}-500`)}>{candidate.preliminaryScore}</span>
                    <p className='text-xs font-semibold text-muted-foreground'>ICP Score</p>
                </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
                 <Badge variant="outline" className={cn(`border-${currentStatus.color}-500/50 bg-${currentStatus.color}-500/10 text-${currentStatus.color}-600`)}>
                    {currentStatus.text}
                </Badge>
                {candidate.analysis.gigante_obvio && (
                    <Badge variant="destructive" className="gap-1.5 bg-red-500/10 border-red-500/20 text-red-600">
                        <AlertTriangle className="w-3 h-3" /> Gigante Obvio
                    </Badge>
                )}
            </div>
            <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </div>
        </motion.div>
    );
};

const SignalDisplay = ({ icon: Icon, label, value, tooltip }: { icon: React.ElementType, label: string, value: 'true' | 'false' | 'unknown' | string, tooltip: string }) => {
    const statusConfig = {
        true: { icon: Check, color: 'text-emerald-500', text: 'Sí' },
        false: { icon: X, color: 'text-red-500', text: 'No' },
        unknown: { icon: Info, color: 'text-amber-500', text: 'Desconocido' },
        high: { icon: BarChart, color: 'text-purple-500', text: 'Alto' },
        medium: { icon: BarChart, color: 'text-purple-500', text: 'Medio' },
        low: { icon: BarChart, color: 'text-purple-500', text: 'Bajo' },
    }
    const currentStatus = statusConfig[value as keyof typeof statusConfig] || { icon: Info, color: 'text-muted-foreground', text: value};
    const StatusIcon = currentStatus.icon;

    return (
        <Tooltip>
            <TooltipTrigger className="w-full">
                <div className="flex items-center gap-3 p-3 bg-secondary rounded-lg">
                    <Icon className="w-5 h-5 text-primary" />
                    <div className="flex-1 text-left">
                        <p className="font-semibold text-sm text-foreground">{label}</p>
                        <p className="text-xs text-muted-foreground">{tooltip}</p>
                    </div>
                    <div className={cn("flex items-center gap-1 font-bold text-sm", currentStatus.color)}>
                        <StatusIcon className="w-4 h-4" />
                        <span>{currentStatus.text}</span>
                    </div>
                </div>
            </TooltipTrigger>
            <TooltipContent side="left"><p>{tooltip}</p></TooltipContent>
        </Tooltip>
    );
}

const CandidateDetailPanel = ({ candidate, onSave, isSaving, isSaved }: { 
    candidate: ProspectCandidate | null; 
    onSave: () => void; 
    isSaving: boolean; 
    isSaved: boolean; 
}) => {
    if (!candidate) {
        return null;
    }

    const { analysis, empresa, web, preliminaryScore, status } = candidate;
    const statusConfig = {
        'Cualificado': { color: 'emerald', text: 'Cualificado' },
        'Dudoso': { color: 'amber', text: 'Dudoso' },
        'Descartado': { color: 'zinc', text: 'Descartado' },
    };
    const currentStatus = statusConfig[status];

    return (
        <div className="h-full flex flex-col">
            <SheetHeader className="p-4 border-b bg-card">
                <SheetTitle className="text-xl font-bold truncate">{empresa}</SheetTitle>
                {web && (
                    <a href={web} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline flex items-center gap-1">
                        {web} <Globe className="w-3 h-3" />
                    </a>
                )}
            </SheetHeader>
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-secondary/30">
                <div className={cn("rounded-xl p-6 text-center text-white", `bg-gradient-to-br from-${currentStatus.color}-500 to-${currentStatus.color}-600 shadow-lg shadow-${currentStatus.color}-500/30`)}>
                    <p className="text-sm font-semibold opacity-80">ICP Score Preliminar</p>
                    <p className="text-6xl font-bold tracking-tighter">{preliminaryScore}</p>
                </div>

                <div className="bg-card p-4 rounded-xl border">
                    <h3 className="font-semibold text-foreground mb-2 flex items-center gap-2"><Sparkles className="w-5 h-5 text-primary"/>Justificación de la IA</h3>
                    <p className="text-sm text-muted-foreground italic">"{analysis.why_this_lead}"</p>
                </div>
                
                <div className="bg-card p-4 rounded-xl border">
                    <h3 className="font-semibold text-foreground mb-3">Análisis Preliminar</h3>
                     <div className="space-y-2">
                        <SignalDisplay icon={Globe} label="Envíos Internacionales" value={analysis.international_shipping_signal} tooltip="Señales de envíos fuera de España (idiomas, divisas, etc.)" />
                        <SignalDisplay icon={Building} label="Volumen Estimado" value={analysis.volumen_proxy_tier} tooltip="Estimación de envíos diarios basada en señales indirectas." />
                        <SignalDisplay icon={Package} label="Formato Parcel" value={analysis.parcel_fit} tooltip="Productos compatibles con paquetería estándar (<25kg)." />
                    </div>
                </div>

                 {analysis.top_signals && analysis.top_signals.length > 0 && (
                    <div className="bg-card p-4 rounded-xl border">
                        <h3 className="font-semibold text-foreground mb-2">Señales Clave Detectadas</h3>
                         <ul className='text-sm space-y-1.5 text-muted-foreground'>
                            {analysis.top_signals.map((signal, i) => (
                                <li key={i} className='flex items-start gap-2'>
                                    <ChevronRight className='w-4 h-4 text-primary mt-0.5 shrink-0'/>
                                    <span>{signal}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
                 {analysis.gigante_obvio && (
                    <div className="p-4 rounded-xl border bg-red-500/10 border-red-500/20 text-red-600">
                        <h3 className="font-semibold flex items-center gap-2"><AlertTriangle className="w-5 h-5"/> Gigante Obvio</h3>
                        <p className="text-sm text-red-600/90 mt-1">{analysis.giant_reason || 'Este es un gran minorista, puede estar saturado y ser difícil de contactar.'}</p>
                    </div>
                 )}

            </div>
            <div className="p-4 border-t bg-card">
                 <Button size="lg" onClick={onSave} disabled={isSaving || isSaved} className="w-full">
                    {isSaving ? <><Sparkles className="w-4 h-4 mr-2 animate-pulse" /> Guardando...</> : isSaved ? <><CheckCircle className="w-4 h-4 mr-2" /> Guardado</> : <><Save className="w-4 h-4 mr-2" /> Guardar Lead</>}
                </Button>
            </div>
        </div>
    );
}

const DiagnosticsPanel = ({ report }: { report: ProspectOutput['report'] | null }) => {
    if (!report) return null;

    return (
        <div className="w-full mt-8 bg-card/80 border rounded-xl p-6 backdrop-blur-md">
            <h3 className="font-semibold text-lg flex items-center gap-2 mb-4">
                <FileText className="w-5 h-5 text-primary" />
                Informe de Diagnóstico
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-center">
                <div className='bg-secondary p-3 rounded-lg'>
                    <p className='text-2xl font-bold'>{report.candidateCount}</p>
                    <p className='text-xs text-muted-foreground'>Candidatos Encontrados</p>
                </div>
                 <div className='bg-secondary p-3 rounded-lg'>
                    <p className='text-2xl font-bold text-emerald-500'>{report.qualifiedCount}</p>
                    <p className='text-xs text-muted-foreground'>Cualificados</p>
                </div>
                 <div className='bg-secondary p-3 rounded-lg'>
                    <p className='text-2xl font-bold text-amber-500'>{report.doubtfulCount}</p>
                    <p className='text-xs text-muted-foreground'>Dudosos</p>
                </div>
                 <div className='bg-secondary p-3 rounded-lg'>
                    <p className='text-2xl font-bold text-zinc-500'>{report.rejectedCount}</p>
                    <p className='text-xs text-muted-foreground'>Descartados</p>
                </div>
            </div>

            {report.rejectedLeads.length > 0 && (
                <div>
                    <h4 className="font-semibold text-md mb-2">Detalle de Descartados</h4>
                    <div className='max-h-60 overflow-y-auto custom-scrollbar border rounded-lg'>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Empresa</TableHead>
                                    <TableHead>Razón del Descarte</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {report.rejectedLeads.map((item, index) => (
                                    <TableRow key={index}>
                                        <TableCell className="font-medium">{item.companyName}</TableCell>
                                        <TableCell>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <span className="cursor-pointer hover:underline flex items-center gap-1">
                                                        {item.reason}
                                                        {item.details && <Info className="w-3.5 h-3.5 text-muted-foreground" />}
                                                    </span>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Detalle del Error: {item.reason}</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                        Este es el error técnico completo devuelto por el sistema. Esta información es útil para depurar el problema.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <div className="bg-secondary p-3 rounded-md text-xs text-foreground font-mono max-h-60 overflow-auto">
                                                        <pre className='whitespace-pre-wrap'>{item.details || 'No hay detalles adicionales.'}</pre>
                                                    </div>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cerrar</AlertDialogCancel>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </div>
            )}
        </div>
    )
}

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [savedLeads, setSavedLeads] = useState<string[]>([]);
  const [savingStates, setSavingStates] = useState<Record<string, boolean>>({});
  const [selectedCandidate, setSelectedCandidate] = useState<ProspectCandidate | null>(null);

  const { isSearching, searchQuery, searchResult, searchError, startSearch, clearSearch } = useSearch();

  const { toast } = useToast();
  const firestore = useFirestore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) {
        toast({
            variant: 'destructive',
            title: 'Campo vacío',
            description: 'Por favor, describe el perfil de cliente que buscas.',
        });
        return;
    }
    
    setSavedLeads([]);
    setSelectedCandidate(null);
    startSearch({ query, region: 'Madrid' });
  };

  const handleSaveLead = async (candidate: ProspectCandidate) => {
    if (!firestore) {
      toast({
        variant: 'destructive',
        title: 'Error de base de datos',
        description: 'No se ha podido conectar con Firestore.',
      });
      return;
    }
    
    setSavingStates(prev => ({...prev, [candidate.id]: true}));

    const newLead: Lead = {
        id: candidate.id, // Use Place ID as Firestore document ID
        empresa: candidate.empresa,
        web: candidate.web || undefined,
        sector: candidate.types ? candidate.types.join(', ') : 'Desconocido',
        zona: 'Por determinar',
        direccion: candidate.address || undefined,
        etapa: 'Nuevo',
        score: candidate.preliminaryScore,
        icpFit: {
            madrid_operativo: { value: candidate.analysis.madrid_operativo },
            internacional: { value: candidate.analysis.international_shipping_signal },
            parcel_fit: { value: candidate.analysis.parcel_fit },
            exclusiones_detectadas: candidate.analysis.exclusiones_detectadas,
            gigante_obvio: candidate.analysis.gigante_obvio,
        },
        decision: {
            razon: candidate.analysis.why_this_lead,
            confianza: 'Media',
        }
    };

    try {
      const leadRef = doc(firestore, 'leads', newLead.id);
      await setDoc(leadRef, newLead, { merge: true });
      toast({
        title: '¡Lead Guardado!',
        description: `${newLead.empresa} ha sido añadido a tus registros.`,
      });
      setSavedLeads(prev => [...prev, candidate.id]);
    } catch (error) {
      console.error('Error saving lead to Firestore:', error);
      toast({
        variant: 'destructive',
        title: 'Error al guardar',
        description: 'No se pudo guardar el lead en la base de datos.',
      });
    } finally {
        setSavingStates(prev => ({...prev, [candidate.id]: false}));
    }
  };
  
  const candidates = searchResult?.candidates;
  const report = searchResult?.report;

  const showResults = !isSearching && candidates !== undefined;
  const showNoResultsMessage = showResults && candidates.length === 0;

  return (
    <Sheet open={!!selectedCandidate} onOpenChange={(isOpen) => !isOpen && setSelectedCandidate(null)}>
        <TooltipProvider>
            <div className="relative flex flex-col items-center justify-start min-h-[calc(100vh-140px)] w-full overflow-hidden p-4 md:p-8 pt-8 md:pt-16">
            <SearchBackground />
            <div className="relative z-10 flex flex-col items-center justify-center w-full h-full">
                <div className="w-full max-w-4xl">
                {!showResults && !isSearching && !searchError && (
                    <motion.div
                    key="search-input"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.4 }}
                    className="w-full"
                    >
                        <Header />
                        <div className='space-y-4 mt-8'>
                            <SearchBar
                                value={query}
                                onChange={setQuery}
                                onSubmit={handleSubmit}
                                placeholder="Ej: Empresas de cosmética vegana que exportan a Francia..."
                            />
                        </div>
                    </motion.div>
                )}

                {isSearching && (
                    <div className="flex flex-col items-center justify-center h-64">
                    <LoadingLines />
                    </div>
                )}

                {showResults && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="w-full"
                    >
                        <div className='text-center mb-8'>
                            <h2 className='text-2xl font-bold'>Resultados de la Prospección</h2>
                            <p className='text-muted-foreground'>"{searchQuery?.query}" en {searchQuery?.region}</p>
                        </div>
                        
                        {showNoResultsMessage ? (
                            <div className="w-full max-w-4xl mx-auto mt-12 text-center bg-card/50 border rounded-lg p-8">
                                <p className="font-semibold text-lg flex items-center justify-center gap-2"><SearchIcon className='w-5 h-5'/> No se encontraron resultados cualificados</p>
                                <p className="text-muted-foreground mt-1">El agente no encontró ningún lead que pasara todos los filtros. Revisa el panel de diagnóstico para más detalles.</p>
                            </div>
                        ) : (
                            candidates && <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
                                {candidates.map(candidate => (
                                    <CandidateCard 
                                        key={candidate.id} 
                                        candidate={candidate} 
                                        onSelect={() => setSelectedCandidate(candidate)}
                                        isSelected={selectedCandidate?.id === candidate.id}
                                    />
                                ))}
                            </div>
                        )}
                        
                        <DiagnosticsPanel report={report || null} />
                        
                        <div className='text-center mt-8'>
                            <Button variant="outline" onClick={() => { clearSearch(); setQuery(''); setSelectedCandidate(null)}}>
                                Nueva Búsqueda
                            </Button>
                        </div>
                    </motion.div>
                )}

                    {searchError && !isSearching && (
                        <div className="w-full max-w-4xl mx-auto mt-12 text-center bg-destructive/10 border border-destructive/20 rounded-lg p-8">
                            <p className="font-semibold text-lg text-destructive">Error en la Búsqueda</p>
                            <p className="text-destructive/80 mt-1">{searchError}</p>
                            <Button variant="outline" onClick={() => { clearSearch(); setQuery(''); }} className='mt-4'>
                                Volver a Intentar
                            </Button>
                        </div>
                    )}
                </div>
            </div>
            </div>
        </TooltipProvider>
        <SheetContent className="w-full sm:max-w-md p-0 border-l overflow-hidden">
            <CandidateDetailPanel 
                candidate={selectedCandidate}
                onSave={() => selectedCandidate && handleSaveLead(selectedCandidate)}
                isSaving={selectedCandidate ? !!savingStates[selectedCandidate.id] : false}
                isSaved={selectedCandidate ? savedLeads.includes(selectedCandidate.id) : false}
            />
        </SheetContent>
    </Sheet>
  );
}
