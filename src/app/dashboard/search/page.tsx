
'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { SearchBar } from '@/components/ui/search-bar';
import { SearchBackground } from '@/components/ui/search-background';
import LoadingLines from '@/components/ui/loading-lines';
import { Bot, Zap, Sparkles, MapPin, Globe, ChevronRight, Save, CheckCircle, FileText, XCircle, Search as SearchIcon, Info, Phone, Star, Package, Building, AlertTriangle } from 'lucide-react';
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

const InfoChip = ({ icon: Icon, text, color, tooltip }: { icon: React.ElementType, text: string, color: string, tooltip: string }) => (
    <Tooltip>
        <TooltipTrigger asChild>
            <Badge variant="outline" className={cn('gap-1.5', color)}>
                <Icon className="w-3 h-3" />
                <span className="font-semibold">{text}</span>
            </Badge>
        </TooltipTrigger>
        <TooltipContent>
            <p>{tooltip}</p>
        </TooltipContent>
    </Tooltip>
);

const CandidateCard = ({ candidate, onSave, isSaving, isSaved }: { candidate: ProspectCandidate, onSave: () => void, isSaving: boolean, isSaved: boolean }) => {
    
    const statusConfig = {
        'Cualificado': { color: 'emerald', text: 'Cualificado', tooltip: 'Score > 65. Recomendado para guardar y enriquecer.'},
        'Dudoso': { color: 'amber', text: 'Dudoso', tooltip: 'Score 50-64. Requiere revisión manual.' },
        'Descartado': { color: 'zinc', text: 'Descartado', tooltip: 'Score < 40 o exclusión detectada.' },
    };
    
    const currentStatus = statusConfig[candidate.status];
    const { analysis } = candidate;

    const signalChips = [
        analysis.international_shipping_signal === 'true' && { icon: Globe, text: 'Internacional', color: 'text-blue-500 border-blue-500/20 bg-blue-500/10', tooltip: 'Señales de envíos internacionales detectadas.' },
        analysis.volumen_proxy_tier !== 'unknown' && { icon: Building, text: `Volumen ${analysis.volumen_proxy_tier}`, color: 'text-purple-500 border-purple-500/20 bg-purple-500/10', tooltip: `Volumen de envíos estimado: ${analysis.volumen_proxy_tier}` },
        analysis.parcel_fit === 'true' && { icon: Package, text: 'Parcel Fit', color: 'text-green-500 border-green-500/20 bg-green-500/10', tooltip: 'Los productos parecen compatibles con paquetería estándar.' },
    ].filter(Boolean) as { icon: React.ElementType, text: string, color: string, tooltip: string }[];


    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="bg-card border rounded-xl p-4 flex flex-col"
        >
            <div className="flex justify-between items-start mb-2">
                 <div className='flex-1 pr-4'>
                    <h3 className="font-bold text-lg text-foreground">{candidate.empresa}</h3>
                    <p className="text-sm text-muted-foreground italic mt-1">"{analysis.why_this_lead}"</p>
                </div>
                <div className='text-right'>
                    <span className={cn('font-bold text-2xl', `text-${currentStatus.color}-500`)}>{candidate.preliminaryScore}</span>
                    <p className='text-xs font-semibold text-muted-foreground'>ICP Score</p>
                </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
                <Tooltip>
                    <TooltipTrigger asChild>
                         <Badge variant="outline" className={cn(`border-${currentStatus.color}-500/50 bg-${currentStatus.color}-500/10 text-${currentStatus.color}-600`)}>
                            {currentStatus.text}
                        </Badge>
                    </TooltipTrigger>
                    <TooltipContent><p>{currentStatus.tooltip}</p></TooltipContent>
                </Tooltip>
                {analysis.gigante_obvio && (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Badge variant="destructive" className="gap-1.5 bg-red-500/10 border-red-500/20 text-red-600">
                                <AlertTriangle className="w-3 h-3" /> Gigante Obvio
                            </Badge>
                        </TooltipTrigger>
                        <TooltipContent><p>{analysis.giant_reason || "Este es un gran minorista, puede estar saturado."}</p></TooltipContent>
                    </Tooltip>
                )}
            </div>

             <div className="my-4 border-t border-border"></div>

            <div className="space-y-2 text-xs text-muted-foreground">
                {signalChips.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap">
                        {signalChips.map(chip => <InfoChip key={chip.text} {...chip} />)}
                    </div>
                )}
                {analysis.top_signals && analysis.top_signals.length > 0 && (
                    <ul className='text-xs space-y-1 pt-2'>
                        {analysis.top_signals.map((signal, i) => (
                            <li key={i} className='flex items-start gap-2'>
                                <ChevronRight className='w-3 h-3 text-primary mt-0.5 shrink-0'/>
                                <span>{signal}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <div className="flex-1"></div>
            
            <div className="flex items-center justify-end mt-4">
                <Button size="sm" onClick={onSave} disabled={isSaving || isSaved}>
                    {isSaving ? <><Sparkles className="w-4 h-4 mr-2 animate-pulse" /> Guardando...</> : isSaved ? <><CheckCircle className="w-4 h-4 mr-2" /> Guardado</> : <><Save className="w-4 h-4 mr-2" /> Guardar Lead</>}
                </Button>
            </div>
        </motion.div>
    );
};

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
        zona: 'Por determinar', // Zone is not provided by Places API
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
            confianza: 'Media', // It's a preliminary score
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
    <TooltipProvider>
        <div className="relative flex flex-col items-center justify-start min-h-[calc(100vh-140px)] w-full overflow-hidden p-4 md:p-8 pt-8 md:pt-16">
        <SearchBackground />
        <div className="relative z-10 flex flex-col items-center justify-center w-full h-full">
            <div className="w-full max-w-3xl">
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
                        candidates && <div className='grid grid-cols-1 lg:grid-cols-2 gap-4'>
                            {candidates.map(candidate => (
                                <CandidateCard 
                                    key={candidate.id} 
                                    candidate={candidate} 
                                    onSave={() => handleSaveLead(candidate)} 
                                    isSaving={savingStates[candidate.id]}
                                    isSaved={savedLeads.includes(candidate.id)}
                                />
                            ))}
                        </div>
                    )}
                    
                    <DiagnosticsPanel report={report || null} />
                    
                    <div className='text-center mt-8'>
                        <Button variant="outline" onClick={() => { clearSearch(); setQuery(''); }}>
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
  );
}
