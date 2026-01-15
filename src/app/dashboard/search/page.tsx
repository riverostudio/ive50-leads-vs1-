'use client';

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SearchBar } from '@/components/ui/search-bar';
import { SearchBackground } from '@/components/ui/search-background';
import LoadingLines from '@/components/ui/loading-lines';
import { Bot, Zap, Sparkles, MapPin, Globe, ChevronRight, Save, CheckCircle } from 'lucide-react';
import { useSearch } from '@/hooks/use-search-store';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Lead } from '@/lib/types';
import { prospectLeads } from '@/ai/flows/prospect-flow';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { doc, setDoc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';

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


export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [comunidad, setComunidad] = useState('Toda España');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<Lead[] | null>(null);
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
    setResults(null);
    setError(null);
    setSavedLeads([]);

    try {
        const response = await prospectLeads({
            queryText: query,
            comunidadAutonoma: comunidad,
        });
        
        // The response can be null or an array.
        // We set the results to an empty array if it's null or has no length.
        setResults(response || []);

    } catch (err) {
        console.error("Error prospecting leads:", err);
        setError("Ha ocurrido un error inesperado durante la prospección. Por favor, inténtalo de nuevo.");
        setResults(null); // Ensure no results are shown on error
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

    setSavedLeads(prev => [...prev, lead.id]); // Visually disable button immediately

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
      setSavedLeads(prev => prev.filter(id => id !== lead.id)); // Re-enable button on error
    }
  };
  
  return (
    <div className="relative flex flex-col items-center justify-start min-h-[calc(100vh-140px)] w-full overflow-hidden p-4 md:p-8 pt-16">
      <SearchBackground />
      <div className="relative z-10 flex flex-col items-center justify-center w-full h-full">
        <div className="w-full max-w-3xl">
          {!results && !isSearching && !error && (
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

           {!isSearching && results && (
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
                {results.length > 0 ? (
                    <div className='grid grid-cols-1 lg:grid-cols-2 gap-4'>
                        {results.map(lead => (
                             <SearchResultCard 
                                key={lead.id} 
                                lead={lead} 
                                onSave={() => handleSaveLead(lead)} 
                                isSaving={false} // This component doesn't manage the saving state itself
                                isSaved={savedLeads.includes(lead.id)}
                            />
                        ))}
                    </div>
                ) : (
                     <div className="w-full max-w-4xl mx-auto mt-12 text-center bg-card/50 border rounded-lg p-8">
                        <p className="font-semibold text-lg">No se encontraron resultados</p>
                        <p className="text-muted-foreground mt-1">El agente no encontró ningún lead que cumpla los criterios. Prueba con una búsqueda diferente o más amplia.</p>
                    </div>
                )}
                 <div className='text-center mt-8'>
                    <Button variant="outline" onClick={() => { setResults(null); setQuery(''); setError(null); }}>
                        Nueva Búsqueda
                    </Button>
                </div>
             </motion.div>
           )}

            {error && !isSearching && (
                 <div className="w-full max-w-4xl mx-auto mt-12 text-center bg-destructive/10 border border-destructive/20 rounded-lg p-8">
                    <p className="font-semibold text-lg text-destructive">Error en la Búsqueda</p>
                    <p className="text-destructive/80 mt-1">{error}</p>
                     <Button variant="outline" onClick={() => { setError(null); setResults(null); }} className='mt-4'>
                        Volver a Intentar
                    </Button>
                </div>
            )}
        </div>
      </div>
    </div>
  );
}
