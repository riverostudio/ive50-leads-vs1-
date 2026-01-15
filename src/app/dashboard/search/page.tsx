
'use client';

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SearchBar } from '@/components/ui/search-bar';
import { SearchBackground } from '@/components/ui/search-background';
import LoadingLines from '@/components/ui/loading-lines';
import { Bot, Zap, Sparkles, MapPin, Globe, ChevronRight, Save, CheckCircle, FileText, XCircle, SearchIcon, Info } from 'lucide-react';
import { useSearch } from '@/hooks/use-search-store';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Lead, ProspectOutput } from '@/lib/types';
import { prospectLeads } from '@/ai/flows/prospect-flow';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { doc, setDoc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

const COMUNIDADES_AUTONOMAS = [
  "Toda España", "Andalucía", "Aragón", "Asturias", "Baleares", "Canarias", 
  "Cantabria", "Castilla-La Mancha", "Castilla y León", "Cataluña", 
  "Ceuta", "Comunidad Valenciana", "Extremadura", "Galicia", "La Rioja", 
  "Madrid", "Melilla", "Murcia", "Navarra", "País Vasco"
];

const Header = () => (
  <motion.div
    initial={{ opacity: 0, y: -20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5 }}
    className="text-center"
  >
    <h1 className="text-4xl md:text-5xl font-bold tracking-tighter text-foreground">
      Explorador Inteligente
    </h1>
    <p className='mt-2 text-muted-foreground max-w-xl mx-auto'>
        Describe el perfil de cliente ideal que buscas y la IA prospectará la web para encontrarlo.
    </p>
  </motion.div>
);

const SearchResultCard = ({ lead, onSave, isSaving, isSaved }: { lead: Lead, onSave: () => void, isSaving: boolean, isSaved: boolean }) => {
    const scoreColor = lead.score >= 90 ? 'emerald' : lead.score >= 80 ? 'amber' : 'zinc';

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="bg-card border rounded-xl p-4 flex flex-col"
        >
            <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-lg text-foreground pr-4">{lead.empresa}</h3>
                <span className={cn('font-bold text-xl', `text-${scoreColor}-500`)}>{lead.score}</span>
            </div>

            <div className='text-sm text-muted-foreground space-y-2 flex-1'>
                <p className='italic'>"{lead.decision?.razon}"</p>
                <div className='border-t pt-2 mt-2 space-y-1.5 text-xs'>
                     <p className='flex items-start gap-2'><span className='text-emerald-500 mt-0.5'>✔</span> <span className='font-semibold'>Encaja:</span> {lead.resumen?.por_que_encaja}</p>
                     <p className='flex items-start gap-2'><span className='text-red-500 mt-0.5'>!</span> <span className='font-semibold'>Riesgo:</span> {lead.resumen?.riesgos}</p>
                </div>
            </div>
            
            <div className="flex items-center justify-between mt-4">
                 <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5" title="Zona">
                        <MapPin className="w-3 h-3" />
                        <span>{lead.zona || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-1.5" title="Internacional">
                        <Globe className="w-3 h-3 text-sky-500" />
                        <span>{lead.icpFit?.internacional?.value ? 'Sí' : 'No'}</span>
                    </div>
                </div>
                <Button size="sm" onClick={onSave} disabled={isSaving || isSaved}>
                    {isSaving ? <><Sparkles className="w-4 h-4 mr-2 animate-pulse" /> Guardando...</> : isSaved ? <><CheckCircle className="w-4 h-4 mr-2" /> Guardado</> : <><Save className="w-4 h-4 mr-2" /> Guardar</>}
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 text-center">
                <div className='bg-secondary p-3 rounded-lg'>
                    <p className='text-2xl font-bold'>{report.candidateCount}</p>
                    <p className='text-xs text-muted-foreground'>Candidatos Encontrados</p>
                </div>
                 <div className='bg-secondary p-3 rounded-lg'>
                    <p className='text-2xl font-bold'>{report.analyzedCount}</p>
                    <p className='text-xs text-muted-foreground'>Leads Cualificados</p>
                </div>
                 <div className='bg-secondary p-3 rounded-lg'>
                    <p className='text-2xl font-bold'>{report.rejectedLeads.length}</p>
                    <p className='text-xs text-muted-foreground'>Leads Descartados</p>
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
                                                        <p className="mt-2 mb-4">Este es el error técnico completo devuelto por el sistema. Esta información es útil para depurar el problema.</p>
                                                        <div className="bg-secondary p-3 rounded-md text-xs text-foreground font-mono max-h-60 overflow-auto">
                                                            <pre className='whitespace-pre-wrap'>{item.details || 'No hay detalles adicionales.'}</pre>
                                                        </div>
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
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
  const [comunidad, setComunidad] = useState('Toda España');
  const [isSearching, setIsSearching] = useState(false);
  const [searchOutput, setSearchOutput] = useState<ProspectOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedLeads, setSavedLeads] = useState<string[]>([]);

  const { toast } = useToast();
  const firestore = useFirestore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) {
        setError('Por favor, introduce un criterio de búsqueda.');
        return;
    }
    
    setIsSearching(true);
    setSearchOutput(null);
    setError(null);
    setSavedLeads([]);

    try {
        const response = await prospectLeads({
            queryText: query,
            comunidadAutonoma: comunidad,
        });
        
        if (!response) {
            throw new Error("El agente no devolvió ninguna respuesta.");
        }
        
        // Ahora response es ProspectOutput, así que podemos establecerlo directamente
        setSearchOutput(response);

        if (response.leads.length === 0 && response.report.candidateCount === 0) {
            // Caso especial: no se encontraron candidatos iniciales. No es un error.
        }

    } catch (err) {
        console.error("Error prospecting leads:", err);
        const errorMessage = err instanceof Error ? err.message : "Error desconocido";
        setError(`Ha ocurrido un error inesperado durante la prospección: ${errorMessage}`);
        setSearchOutput(null);
    } finally {
        setIsSearching(false);
    }
  };

  const handleSaveLead = async (lead: Lead) => {
    if (!firestore) {
      toast({
        variant: 'destructive',
        title: 'Error de base de datos',
        description: 'No se ha podido conectar con Firestore.',
      });
      return;
    }

    setSavedLeads(prev => [...prev, lead.id]);

    try {
      const leadRef = doc(firestore, 'leads', lead.id);
      await setDoc(leadRef, lead);
      toast({
        title: '¡Lead Guardado!',
        description: `${lead.empresa} ha sido añadido a tus registros.`,
      });
    } catch (error) {
      console.error('Error saving lead to Firestore:', error);
      toast({
        variant: 'destructive',
        title: 'Error al guardar',
        description: 'No se pudo guardar el lead en la base de datos.',
      });
      setSavedLeads(prev => prev.filter(id => id !== lead.id));
    }
  };
  
  const results = searchOutput?.leads;
  const report = searchOutput?.report;

  const showResults = !isSearching && results !== undefined;
  const showNoResultsMessage = showResults && results.length === 0;

  return (
    <TooltipProvider>
        <div className="relative flex flex-col items-center justify-start min-h-[calc(100vh-140px)] w-full overflow-hidden p-4 md:p-8 pt-16">
        <SearchBackground />
        <div className="relative z-10 flex flex-col items-center justify-center w-full h-full">
            <div className="w-full max-w-3xl">
            {!showResults && !isSearching && !error && (
                <motion.div
                key="search-input"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.4 }}
                className="space-y-8"
                >
                    <Header />
                    <div className='space-y-4'>
                        <SearchBar
                            value={query}
                            onChange={setQuery}
                            onSubmit={handleSubmit}
                            placeholder="Ej: Empresas de cosmética vegana que exportan a Francia..."
                        />
                        <div className="max-w-sm mx-auto">
                            <Select value={comunidad} onValueChange={setComunidad}>
                                <SelectTrigger className="w-full bg-card/50 backdrop-blur-sm">
                                    <SelectValue placeholder="Filtrar por Comunidad Autónoma" />
                                </SelectTrigger>
                                <SelectContent>
                                    {COMUNIDADES_AUTONOMAS.map(c => (
                                    <SelectItem key={c} value={c}>{c}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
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
                        <p className='text-muted-foreground'>"{query}" en {comunidad}</p>
                    </div>
                    
                    {showNoResultsMessage ? (
                         <div className="w-full max-w-4xl mx-auto mt-12 text-center bg-card/50 border rounded-lg p-8">
                            <p className="font-semibold text-lg flex items-center justify-center gap-2"><SearchIcon className='w-5 h-5'/> No se encontraron resultados cualificados</p>
                            <p className="text-muted-foreground mt-1">El agente no encontró ningún lead que pasara todos los filtros. Revisa el panel de diagnóstico para más detalles.</p>
                        </div>
                    ) : (
                        <div className='grid grid-cols-1 lg:grid-cols-2 gap-4'>
                            {results.map(lead => (
                                <SearchResultCard 
                                    key={lead.id} 
                                    lead={lead} 
                                    onSave={() => handleSaveLead(lead)} 
                                    isSaving={savedLeads.includes(lead.id)}
                                    isSaved={savedLeads.includes(lead.id)}
                                />
                            ))}
                        </div>
                    )}
                    
                    <DiagnosticsPanel report={report || null} />
                    
                    <div className='text-center mt-8'>
                        <Button variant="outline" onClick={() => { setSearchOutput(null); setQuery(''); setError(null); }}>
                            Nueva Búsqueda
                        </Button>
                    </div>
                </motion.div>
            )}

                {error && !isSearching && (
                    <div className="w-full max-w-4xl mx-auto mt-12 text-center bg-destructive/10 border border-destructive/20 rounded-lg p-8">
                        <p className="font-semibold text-lg text-destructive">Error en la Búsqueda</p>
                        <p className="text-destructive/80 mt-1">{error}</p>
                        <Button variant="outline" onClick={() => { setError(null); setSearchOutput(null); }} className='mt-4'>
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
