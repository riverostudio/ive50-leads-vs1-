
'use client';

import React, { useState, useEffect, Suspense, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { SearchBar } from '@/components/ui/search-bar';
import { SearchBackground } from '@/components/ui/search-background';
import {
  Bot,
  Zap,
  Sparkles,
  ChevronRight,
  Save,
  CheckCircle,
  FileText,
  XCircle,
  Search as SearchIcon,
  Info,
  Phone,
  Star,
  Package,
  Building,
  AlertTriangle,
  Check,
  X,
  Globe,
  Database,
  Users,
  BarChart,
  Loader2,
  MapPin,
  User,
  Link as LinkIcon,
  Mail,
  Filter,
} from 'lucide-react';
import { useSearch } from '@/hooks/use-search-store';
import type {
  Lead,
  ProspectCandidate,
  ProspectOutput,
  Coordenadas,
  FindSourcesOutput,
  FindContactOutput,
  CnaeAnalysisOutput,
  Fuente,
  SearchQuery,
} from '@/lib/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { doc, setDoc, collection } from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { Badge } from '@/components/ui/badge';
import { geocodeAddress } from '../actions';
import { useUserLocation } from '@/hooks/use-user-location';
import { APIProvider, Map as GoogleMap, AdvancedMarker, Pin } from '@vis.gl/react-google-maps';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import LoadingLines from '@/components/ui/loading-lines';


import {
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
  TooltipContent,
} from '@/components/ui/tooltip';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getSourcesForCandidate, getContactForCandidate, getCnaeAnalysisForCandidate } from './actions';
import { useTaskManager } from '@/hooks/use-task-manager';
import { v4 as uuidv4 } from 'uuid';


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

const SearchPhasesAnimation = () => {
  const phases = [
    { text: "Fase 1: Descubrimiento de Candidatos", icon: Bot },
    { text: "Fase 2: Filtrado y Análisis Web", icon: Filter },
    { text: "Fase 3: Veredicto y Puntuación por IA", icon: Sparkles },
    { text: "Fase 4: Compilando Resultados", icon: CheckCircle },
  ];

  const [currentPhaseIndex, setCurrentPhaseIndex] = useState(0);

  useEffect(() => {
    // This timer is just for visual effect, to cycle through phases.
    // The actual search time is independent of this.
    const timer = setInterval(() => {
      setCurrentPhaseIndex(prev => (prev + 1));
    }, 4000); // Cycle every 4 seconds

    return () => clearInterval(timer);
  }, []);
  
  const ActivePhase = phases[currentPhaseIndex % phases.length];
  const Icon = ActivePhase.icon;

  return (
    <div className="w-full max-w-md mx-auto">
        <div className="relative h-24">
            <AnimatePresence>
                <motion.div
                    key={currentPhaseIndex}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.5 }}
                    className="absolute inset-0 flex flex-col items-center justify-center text-center"
                >
                    <div className="p-3 bg-primary/10 rounded-full mb-2">
                        <Icon className="w-6 h-6 text-primary" />
                    </div>
                    <p className="font-semibold text-foreground">{ActivePhase.text}</p>
                </motion.div>
            </AnimatePresence>
        </div>
    </div>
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
            <TooltipTrigger asChild>
                <div className="flex items-center gap-3 p-3 bg-secondary rounded-lg cursor-help">
                    <Icon className="w-5 h-5 text-primary" />
                    <div className="flex-1 text-left">
                        <p className="font-semibold text-sm text-foreground">{label}</p>
                    </div>
                    <div className={cn("flex items-center gap-1 font-bold text-sm", currentStatus.color)}>
                        <StatusIcon className="w-4 h-4" />
                        <span>{currentStatus.text}</span>
                    </div>
                </div>
            </TooltipTrigger>
            <TooltipContent>
                <p className='max-w-xs'>{tooltip}</p>
            </TooltipContent>
        </Tooltip>
    );
}

const ContactItem = ({ item, type }: { item: { value: string; source: string }; type: 'email' | 'phone' }) => {
    const formatPhoneNumber = (phone: string) => {
        if (phone.length !== 9) return phone;
        return `+34 ${phone.slice(0, 3)} ${phone.slice(3, 6)} ${phone.slice(6, 9)}`;
    };

    const href = type === 'email' ? `mailto:${item.value}` : `tel:+34${item.value}`;
    const displayValue = type === 'phone' ? formatPhoneNumber(item.value) : item.value;
    const Icon = type === 'email' ? Mail : Phone;

    return (
        <div className="flex items-center justify-between p-2 rounded-md bg-secondary/50">
            <a href={href} className="flex items-center gap-2 text-sm font-mono text-foreground hover:text-primary transition-colors">
                <Icon className="w-4 h-4 text-muted-foreground" />
                {displayValue}
            </a>
            <Badge variant="outline" className="text-xs">{item.source}</Badge>
        </div>
    );
};

const CandidateDetailPanel = ({ candidate, onSave, isSaving, isSaved }: { 
    candidate: ProspectCandidate | null; 
    onSave: (coords?: Coordenadas, contact?: FindContactOutput, sources?: FindSourcesOutput, cnae?: CnaeAnalysisOutput) => void; 
    isSaving: boolean; 
    isSaved: boolean; 
}) => {
    const [leadCoords, setLeadCoords] = useState<Coordenadas | null>(null);
    const [isGeocoding, setIsGeocoding] = useState(false);
    const { userLocation } = useUserLocation();
    const { toast } = useToast();
    const { runTask, getTaskForCandidate } = useTaskManager();

    const sourcesTask = candidate ? getTaskForCandidate(candidate.id, 'Fuentes') : undefined;
    const isFetchingSources = sourcesTask?.status === 'running';
    const sourcesResult = sourcesTask?.status === 'completed' ? sourcesTask.result as { data?: FindSourcesOutput } : null;
    const sourcesError = sourcesTask?.status === 'error' ? sourcesTask.error : null;

    const contactTask = candidate ? getTaskForCandidate(candidate.id, 'Contacto') : undefined;
    const isFetchingContact = contactTask?.status === 'running';
    const contactResult = contactTask?.status === 'completed' ? contactTask.result as { data?: FindContactOutput } : null;
    const contactError = contactTask?.status === 'error' ? contactTask.error : null;

    const cnaeTask = candidate ? getTaskForCandidate(candidate.id, 'Análisis CNAE') : undefined;
    const isFetchingCnae = cnaeTask?.status === 'running';
    const cnaeResult = cnaeTask?.status === 'completed' ? cnaeTask.result as { data?: CnaeAnalysisOutput } : null;
    const cnaeError = cnaeTask?.status === 'error' ? cnaeTask.error : null;

    useEffect(() => {
        setLeadCoords(null);
    }, [candidate]);
    
    const handleTabChange = async (tab: string) => {
        if (tab === 'ubicacion' && candidate && candidate.address && !leadCoords && !isGeocoding) {
            setIsGeocoding(true);
            const result = await geocodeAddress(candidate.address);
            if (result.data) {
                setLeadCoords(result.data);
            } else {
                toast({
                    variant: "destructive",
                    title: "Error de Ubicación",
                    description: "No se pudo encontrar la dirección de este lead.",
                });
            }
            setIsGeocoding(false);
        }
    };

    const handleFetchSources = async () => {
        if (!candidate) return;
        runTask(
            `Fuentes para ${candidate.empresa}`,
            { candidate },
            getSourcesForCandidate({
                companyName: candidate.empresa,
                companyWebsite: candidate.web || undefined,
            })
        );
        toast({
            title: "Iniciando búsqueda de fuentes...",
            description: "La tarea se está ejecutando en segundo plano. Te notificaremos cuando termine.",
        });
    };

    const handleFetchContact = async () => {
        if (!candidate) return;
        runTask(
            `Contacto para ${candidate.empresa}`,
            { candidate },
            getContactForCandidate({
                companyName: candidate.empresa,
                companyWebsite: candidate.web || undefined,
            })
        );
        toast({
            title: "Iniciando búsqueda de contacto...",
            description: "La tarea se está ejecutando en segundo plano. Te notificaremos cuando termine.",
        });
    };

    const handleFetchCnae = async () => {
        if (!candidate) return;
        runTask(
            `Análisis CNAE para ${candidate.empresa}`,
            { candidate },
            getCnaeAnalysisForCandidate({
                companyName: candidate.empresa,
                companyWebsite: candidate.web || undefined,
            })
        );
        toast({
            title: "Iniciando análisis CNAE...",
            description: "La tarea se está ejecutando en segundo plano. Te notificaremos cuando termine.",
        });
    };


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
    const safeWebUrl = web && !web.startsWith('http') ? `https://${web}` : web;
    const sources = sourcesResult?.data?.sources;
    const contact = contactResult?.data;
    const cnaeAnalysis = cnaeResult?.data;

    return (
        <Tabs defaultValue="analisis" className="h-full flex flex-col" onValueChange={handleTabChange}>
            <SheetHeader className="p-4 border-b bg-card">
                <SheetTitle className="text-xl font-bold truncate">{empresa}</SheetTitle>
                {safeWebUrl && (
                    <a href={safeWebUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline flex items-center gap-1">
                        {web} <Globe className="w-3 h-3" />
                    </a>
                )}
                 <div className="pt-2">
                    <TabsList className="grid w-full grid-cols-5">
                        <TabsTrigger value="analisis"><Sparkles className="w-4 h-4 mr-2" />Análisis</TabsTrigger>
                        <TabsTrigger value="ubicacion"><MapPin className="w-4 h-4 mr-2" />Ubicación</TabsTrigger>
                        <TabsTrigger value="fuentes"><LinkIcon className="w-4 h-4 mr-2" />Fuentes</TabsTrigger>
                        <TabsTrigger value="contacto"><User className="w-4 h-4 mr-2" />Contacto</TabsTrigger>
                        <TabsTrigger value="cnae"><BarChart className="w-4 h-4 mr-2" />CNAE</TabsTrigger>
                    </TabsList>
                </div>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto bg-secondary/30">
                 <TabsContent value="analisis" className="p-4 space-y-4 m-0">
                    <div className={cn("rounded-xl p-6 text-center text-white", `bg-gradient-to-br from-${currentStatus.color}-500 to-${currentStatus.color}-600 shadow-lg shadow-${currentStatus.color}-500/30`)}>
                        <p className="text-sm font-semibold opacity-80">ICP Score Preliminar</p>
                        <p className="text-6xl font-bold tracking-tighter">{preliminaryScore}</p>
                    </div>

                    <div className="bg-card p-4 rounded-xl border">
                        <h3 className="font-semibold text-foreground mb-2 flex items-center gap-2"><Sparkles className="w-5 h-5 text-primary"/>Justificación de la IA</h3>
                        <p className="text-sm text-muted-foreground italic">"{analysis.why_this_lead}"</p>
                         {analysis.evidence?.snippet && (
                            <div className="mt-3 text-xs border-l-2 pl-2 border-primary/50">
                                <p className="font-semibold text-primary">Evidencia:</p>
                                <p className="text-muted-foreground italic">"{analysis.evidence.snippet}"</p>
                                {analysis.evidence.url && <a href={analysis.evidence.url} target='_blank' rel="noopener noreferrer" className='text-primary/80 hover:underline'>Fuente</a>}
                            </div>
                        )}
                    </div>
                    
                    <div className="bg-card p-4 rounded-xl border">
                        <h3 className="font-semibold text-foreground mb-3">Análisis Preliminar</h3>
                        <div className="space-y-2">
                            <SignalDisplay icon={Globe} label="Envíos Internacionales" value={analysis.international_shipping_signal} tooltip="Mide si la empresa muestra señales de envíos internacionales, un indicador clave para la expansión." />
                            <SignalDisplay icon={Building} label="Volumen Estimado" value={analysis.volumen_estimado_tier} tooltip="Estima el volumen potencial de envíos diarios (alto, medio, bajo). Es un proxy del tamaño de la oportunidad."/>
                            <SignalDisplay icon={Package} label="Formato Parcel" value={analysis.parcel_fit} tooltip="Verifica si el producto es compatible con paquetería estándar (menos de 25kg), un requisito para nuestras operaciones." />
                        </div>
                    </div>

                    {analysis.gigante_obvio && (
                        <div className="p-4 rounded-xl border bg-red-500/10 border-red-500/20 text-red-600">
                            <h3 className="font-semibold flex items-center gap-2"><AlertTriangle className="w-5 h-5"/> Gigante Obvio</h3>
                            <p className="text-sm text-red-600/90 mt-1">Este es un gran minorista, puede estar saturado y ser difícil de contactar.</p>
                        </div>
                    )}
                </TabsContent>
                <TabsContent value="ubicacion" className="p-4 m-0 h-full">
                     {!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ? (
                        <div className="flex items-center justify-center h-full bg-card rounded-lg text-muted-foreground">
                            Google Maps API Key is missing.
                        </div>
                    ) : isGeocoding ? (
                        <div className="flex items-center justify-center h-full bg-card rounded-lg text-muted-foreground">
                            <Loader2 className="w-6 h-6 animate-spin mr-2" /> Buscando ubicación...
                        </div>
                    ) : leadCoords ? (
                        <div className="h-[calc(100%-1rem)] rounded-lg overflow-hidden border border-border">
                            <APIProvider apiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}>
                                <GoogleMap
                                    defaultCenter={leadCoords}
                                    defaultZoom={12}
                                    mapId="c833b1282a5c9339"
                                    gestureHandling={'greedy'}
                                    disableDefaultUI={true}
                                >
                                    <AdvancedMarker position={leadCoords} title={empresa}>
                                        <Pin background={'#10B981'} glyphColor={'#FFFFFF'} borderColor={'#FFFFFF'}>
                                            <Building className="w-5 h-5" />
                                        </Pin>
                                    </AdvancedMarker>
                                    {userLocation?.coords && (
                                        <AdvancedMarker position={userLocation.coords} title={'Tu ubicación'}>
                                            <Pin background={'#A855F7'} glyphColor={'#FFFFFF'} borderColor={'#FFFFFF'}>
                                                <User className="w-5 h-5" />
                                            </Pin>
                                        </AdvancedMarker>
                                    )}
                                </GoogleMap>
                            </APIProvider>
                        </div>
                    ) : (
                        <div className="flex items-center justify-center h-full bg-card rounded-lg text-muted-foreground text-center p-4">
                            {!candidate.address ? "Este lead no tiene una dirección registrada." : "No se ha podido encontrar la dirección."}
                        </div>
                    )}
                </TabsContent>
                <TabsContent value="fuentes" className="p-4 space-y-4 m-0">
                    {isFetchingSources ? (
                        <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-center">
                            <Loader2 className="w-8 h-8 animate-spin mb-4" />
                            <p className="font-semibold">Buscando fuentes...</p>
                            <p className="text-sm">La IA está rastreando la web.</p>
                        </div>
                    ) : sources ? (
                        <div className="space-y-3">
                            {sources.length > 0 ? (
                                sources.map((source, index) => (
                                <Card key={index} className="p-3 bg-card hover:bg-secondary transition-colors">
                                    <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline truncate block text-sm">{source.name}</a>
                                    <p className="text-xs text-muted-foreground truncate">{source.url}</p>
                                </Card>
                                ))
                            ) : (
                                <div className="text-center text-muted-foreground py-10">
                                    <FileText className="w-8 h-8 mx-auto mb-2" />
                                    <p className="font-semibold">No se encontraron fuentes adicionales.</p>
                                    <p className="text-sm">La IA no encontró más información relevante para este lead.</p>
                                </div>
                            )}
                        </div>
                    ) : sourcesError ? (
                        <div className="text-center text-destructive py-10">
                            <AlertTriangle className="w-8 h-8 mx-auto mb-2" />
                            <p className="font-semibold">Error al buscar fuentes</p>
                            <p className="text-sm">{sourcesError}</p>
                            <Button onClick={handleFetchSources} variant="secondary" className="mt-4">Reintentar</Button>
                        </div>
                    ) : (
                        <div className="text-center pt-10">
                            <Button onClick={handleFetchSources} disabled={isFetchingSources} size="lg">
                                {isFetchingSources ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <SearchIcon className="w-4 h-4 mr-2" />}
                                Ver todas las fuentes
                            </Button>
                            <p className="text-xs text-muted-foreground mt-3">Busca en la web para encontrar perfiles, noticias y más.</p>
                        </div>
                    )}
                </TabsContent>
                 <TabsContent value="contacto" className="p-4 space-y-4 m-0">
                    {isFetchingContact ? (
                        <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-center">
                            <Loader2 className="w-8 h-8 animate-spin mb-4" />
                            <p className="font-semibold">Buscando contacto...</p>
                            <p className="text-sm">La IA y el escáner de código están analizando la web.</p>
                        </div>
                    ) : contact ? (
                        <div className="space-y-6">
                            {contact.contacto_sugerido && (
                                <Card className="p-4 bg-card">
                                    <h3 className="font-semibold text-foreground mb-2 flex items-center gap-2"><User className="w-5 h-5 text-primary"/>Contacto Sugerido por IA</h3>
                                    <p className="text-lg font-bold text-primary">{contact.contacto_sugerido}</p>
                                    {contact.razon && <p className="text-sm text-muted-foreground mt-1 italic">"{contact.razon}"</p>}
                                </Card>
                            )}

                            {(contact.emails && contact.emails.length > 0) && (
                                <Card className="p-4 bg-card">
                                    <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2"><Mail className="w-5 h-5 text-primary"/>Emails Encontrados</h3>
                                    <div className="space-y-2">
                                        {contact.emails.sort((a,b) => a.source.localeCompare(b.source) * -1).map(email => (
                                            <ContactItem key={email.value} item={email} type="email" />
                                        ))}
                                    </div>
                                </Card>
                            )}

                            {(contact.telefonos && contact.telefonos.length > 0) && (
                                <Card className="p-4 bg-card">
                                    <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2"><Phone className="w-5 h-5 text-primary"/>Teléfonos Encontrados</h3>
                                    <div className="space-y-2">
                                        {contact.telefonos.sort((a,b) => a.source.localeCompare(b.source) * -1).map(telefono => (
                                            <ContactItem key={telefono.value} item={telefono} type="phone" />
                                        ))}
                                    </div>
                                </Card>
                            )}
                            
                            {!contact.contacto_sugerido && (!contact.emails || contact.emails.length === 0) && (!contact.telefonos || contact.telefonos.length === 0) ? (
                                <div className="text-center text-muted-foreground py-10">
                                    <User className="w-8 h-8 mx-auto mb-2" />
                                    <p className="font-semibold">No se ha encontrado información de contacto.</p>
                                    <p className="text-sm">El sistema no pudo identificar un rol, email o teléfono en la web.</p>
                                </div>
                            ) : null}
                        </div>
                    ) : contactError ? (
                        <div className="text-center text-destructive py-10">
                            <AlertTriangle className="w-8 h-8 mx-auto mb-2" />
                            <p className="font-semibold">Error al buscar contacto</p>
                            <p className="text-sm">{contactError}</p>
                            <Button onClick={handleFetchContact} variant="secondary" className="mt-4">Reintentar</Button>
                        </div>
                    ) : (
                        <div className="text-center pt-10">
                            <Button onClick={handleFetchContact} disabled={isFetchingContact} size="lg">
                                {isFetchingContact ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <SearchIcon className="w-4 h-4 mr-2" />}
                                Buscar Contacto y Datos
                            </Button>
                            <p className="text-xs text-muted-foreground mt-3">Encuentra un rol sugerido, emails y teléfonos.</p>
                        </div>
                    )}
                </TabsContent>
                <TabsContent value="cnae" className="p-4 space-y-4 m-0">
                    {isFetchingCnae ? (
                        <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-center">
                            <Loader2 className="w-8 h-8 animate-spin mb-4" />
                            <p className="font-semibold">Investigando CNAE...</p>
                            <p className="text-sm">La IA está consultando bases de datos de empresas.</p>
                        </div>
                    ) : cnaeAnalysis ? (
                        <Card className="p-4 bg-card">
                            <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2"><BarChart className="w-5 h-5 text-primary"/>Análisis Sectorial (CNAE)</h3>
                            <div className='space-y-2'>
                                <p className="text-sm text-muted-foreground">Código: <span className="font-bold text-foreground text-base font-mono bg-secondary px-2 py-1 rounded-md">{cnaeAnalysis.cnaeCode}</span></p>
                                <p className="text-sm text-muted-foreground">Descripción: <span className="font-semibold text-foreground">{cnaeAnalysis.cnaeDescription}</span></p>
                                <div className='pt-2'>
                                    <p className="text-sm font-semibold text-primary">Implicaciones para Hive50:</p>
                                    <p className="text-sm text-foreground/90 italic">"{cnaeAnalysis.implications}"</p>
                                </div>
                                <div className='pt-2'>
                                    <Badge variant={cnaeAnalysis.confidence === 'Alta' ? 'default' : cnaeAnalysis.confidence === 'Media' ? 'secondary' : 'outline'}>Confianza: {cnaeAnalysis.confidence}</Badge>
                                </div>
                            </div>
                        </Card>
                    ) : cnaeError ? (
                        <div className="text-center text-destructive py-10">
                            <AlertTriangle className="w-8 h-8 mx-auto mb-2" />
                            <p className="font-semibold">Error en Análisis CNAE</p>
                            <p className="text-sm">{cnaeError}</p>
                            <Button onClick={handleFetchCnae} variant="secondary" className="mt-4">Reintentar</Button>
                        </div>
                    ) : (
                        <div className="text-center pt-10">
                            <Button onClick={handleFetchCnae} disabled={isFetchingCnae} size="lg">
                                {isFetchingCnae ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <SearchIcon className="w-4 h-4 mr-2" />}
                                Investigar CNAE con IA
                            </Button>
                            <p className="text-xs text-muted-foreground mt-3">Analiza la clasificación oficial de la empresa para validar su sector.</p>
                        </div>
                    )}
                </TabsContent>
            </div>
            <div className="p-4 border-t bg-card">
                 <Button size="lg" onClick={() => onSave(leadCoords || undefined, contactResult?.data, sourcesResult?.data, cnaeResult?.data)} disabled={isSaving || isSaved} className="w-full">
                    {isSaving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Guardando...</> : isSaved ? <><CheckCircle className="w-4 h-4 mr-2" /> Guardado</> : <><Save className="w-4 h-4 mr-2" /> Guardar Lead</>}
                </Button>
            </div>
        </Tabs>
    );
}

const DiagnosticsSummary = ({ report }: { report: ProspectOutput['report'] | null }) => {
    if (!report) return null;

    const summaryItems = [
        {
            title: 'CANDIDATOS',
            subtitle: 'Leads encontrados',
            value: report.candidateCount,
            icon: Database,
            color: 'text-primary',
        },
        {
            title: 'CUALIFICADOS',
            subtitle: 'Alta Prioridad',
            value: report.qualifiedCount,
            icon: CheckCircle,
            color: 'text-emerald-500',
        },
        {
            title: 'DUDOSOS',
            subtitle: 'Requieren Revisión',
            value: report.doubtfulCount,
            icon: Users,
            color: 'text-amber-500',
        },
        {
            title: 'DESCARTADOS',
            subtitle: 'Filtro de IA',
            value: report.rejectedCount,
            icon: XCircle,
            color: 'text-zinc-500',
        },
    ];

    return (
        <div className='w-full'>
            <h2 className="text-2xl font-bold tracking-tight text-foreground mb-4">Resumen de Ejecución</h2>
            <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4'>
                {summaryItems.map((item) => (
                    <Card key={item.title} className="p-4 flex items-start gap-4">
                        <item.icon className={cn("w-8 h-8", item.color)} />
                        <div>
                            <p className="text-2xl font-bold text-foreground">{item.value}</p>
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{item.title}</p>
                            <p className="text-xs text-muted-foreground">{item.subtitle}</p>
                        </div>
                    </Card>
                ))}
            </div>
        </div>
    )
}

const CandidateCard = ({ candidate, onSelect, isSaved }: { candidate: ProspectCandidate, onSelect: () => void, isSaved: boolean }) => {
    
    const statusConfig = {
        'Cualificado': 'emerald',
        'Dudoso': 'amber',
        'Descartado': 'zinc',
    };
    
    const color = statusConfig[candidate.status];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            onClick={onSelect}
            className="bg-card border rounded-2xl p-5 cursor-pointer transition-all duration-300 group relative shadow-md hover:shadow-xl hover:border-primary/30"
        >
            <div className={cn(
                "absolute top-4 right-4 w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg border-2",
                `bg-${color}-500/10 text-${color}-600 border-${color}-500/50`
            )}>
                {candidate.preliminaryScore}
            </div>

            <div className='pr-16'>
                <h3 className="font-bold text-lg text-foreground truncate">{candidate.empresa}</h3>
                {candidate.address && <p className="text-xs text-muted-foreground mt-0.5 truncate">{candidate.address}</p>}
            </div>

            <p className="text-sm text-muted-foreground mt-3 h-10 line-clamp-2">
                {candidate.analysis.why_this_lead}
            </p>
            
            {candidate.analysis.evidence?.snippet && (
                <div className="mt-2 text-xs border-l-2 pl-2 border-primary/30 italic text-muted-foreground">
                    <span className="font-semibold text-primary/80 not-italic">Evidencia:</span> "{candidate.analysis.evidence.snippet}"
                </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2">
                 {isSaved ? (
                    <Badge variant="outline" className="border-emerald-500/50 bg-emerald-500/10 text-emerald-600 font-semibold">
                        <CheckCircle className="w-4 h-4 mr-1.5" />
                        Guardado
                    </Badge>
                 ) : (
                    <Badge variant="outline" className={cn(`border-${color}-500/50 bg-${color}-500/10 text-${color}-600`)}>
                        {candidate.status}
                    </Badge>
                 )}
                {candidate.analysis.gigante_obvio && (
                    <Badge variant="destructive" className="border-red-500/50 bg-red-500/10 text-red-600">Gigante Obvio</Badge>
                )}
                <Badge variant="secondary">{candidate.analysis.international_shipping_signal === 'true' ? 'Internacional' : 'Nacional'}</Badge>
                <Badge variant="secondary">Vol: {candidate.analysis.volumen_estimado_tier}</Badge>
            </div>
        </motion.div>
    );
};

const RejectedLeadAnalysis = ({ details }: { details: string | undefined }) => {
    if (!details || !details.startsWith('Score:')) {
        return <p className="text-xs text-muted-foreground mt-2 line-clamp-3">{details || 'Sin detalles adicionales.'}</p>;
    }

    const madridMatch = details.match(/Madrid: (true|false|unknown)/);
    const parcelFitMatch = details.match(/Parcel Fit: (true|false|unknown)/);
    const internacionalMatch = details.match(/Internacional: (true|false|unknown)/);

    const analysisItems = [
        { label: 'Opera en Madrid', value: madridMatch ? madridMatch[1] : 'unknown' },
        { label: 'Apto para Paquetería', value: parcelFitMatch ? parcelFitMatch[1] : 'unknown' },
        { label: 'Señal Internacional', value: internacionalMatch ? internacionalMatch[1] : 'unknown' },
    ];

    const AnalysisItem = ({ label, value }: { label: string, value: string }) => {
        const icons = {
            'true': <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />,
            'false': <XCircle className="w-3.5 h-3.5 text-red-500" />,
            'unknown': <Info className="w-3.5 h-3.5 text-amber-500" />,
        };
        const text = {
            'true': 'Sí',
            'false': 'No',
            'unknown': '?',
        }
        return (
            <div className="flex items-center justify-between text-xs py-1">
                <span className="text-muted-foreground">{label}</span>
                <span className="flex items-center gap-1 font-semibold">
                    {icons[value as keyof typeof icons]}
                    <span>{text[value as keyof typeof text]}</span>
                </span>
            </div>
        );
    }

    return (
        <div className="mt-2 space-y-1">
            <h5 className="text-xs font-bold text-foreground">Análisis Rápido:</h5>
            {analysisItems.map(item => <AnalysisItem key={item.label} label={item.label} value={item.value} />)}
        </div>
    );
};

const RejectedLeadCard = ({ rejected }: { rejected: ProspectOutput['report']['rejectedLeads'][0] }) => {
    const reasonTranslations: Record<string, string> = {
        "Dominio institucional": "Institución Pública",
        "Palabra clave institucional en nombre": "Nombre Sugiere Institución",
        "Servicio B2B en nombre": "Empresa de Servicios B2B",
        "Tipo de negocio institucional": "Categoría Institucional",
        "Tipo de negocio de servicios": "Categoría de Servicios",
        "Tipo de negocio fuera de objetivo": "Fuera de Nuestro Sector",
        "URL no válida": "Web No Válida",
        "Web inaccesible": "Web No Responde",
        "Fallo de la IA": "Error de Análisis IA",
        "Error en análisis": "Fallo Técnico",
    };

    const isLowScore = rejected.reason.startsWith('Puntuación baja');
    const translatedReason = isLowScore ? 'Puntuación Baja' : reasonTranslations[rejected.reason] || rejected.reason;

    return (
        <Card className="p-4 bg-secondary/50 flex flex-col justify-between">
            <div>
                <h4 className="font-bold text-sm text-foreground truncate">{rejected.companyName}</h4>
                <Badge variant="outline" className="mt-1 text-xs bg-zinc-500/10 border-zinc-500/20 text-zinc-600 font-semibold">
                    {translatedReason}
                </Badge>
                
                {isLowScore ? (
                    <RejectedLeadAnalysis details={rejected.details} />
                ) : (
                    <p className="text-xs text-muted-foreground mt-2 line-clamp-3">{rejected.details}</p>
                )}
            </div>

            {rejected.websiteUrl && (
                <a 
                    href={rejected.websiteUrl.startsWith('http') ? rejected.websiteUrl : `https://${rejected.websiteUrl}`} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-xs text-primary hover:underline mt-3 inline-block self-start"
                >
                    Visitar web <ChevronRight className="w-3 h-3 inline"/>
                </a>
            )}
        </Card>
    );
};

function SearchPage() {
  const [query, setQuery] = useState('');
  const [savedLeads, setSavedLeads] = useState<string[]>([]);
  const [savingStates, setSavingStates] = useState<Record<string, boolean>>({});
  const [selectedCandidate, setSelectedCandidate] = useState<ProspectCandidate | null>(null);

  const { 
    isSearching, 
    searchQuery, 
    searchResult, 
    searchError, 
    startSearch, 
    prospectMore,
    clearSearch,
    hasUnseenResults,
    clearSearchNotification 
  } = useSearch();

  const { toast } = useToast();
  const firestore = useFirestore();
  const searchParams = useSearchParams();
  const router = useRouter();

  const searchQueriesCollection = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'searchQueries');
  }, [firestore]);
  const { data: searchHistory } = useCollection<SearchQuery>(searchQueriesCollection);

  const recentSearches = useMemo(() => {
    if (!searchHistory) return [];
    
    const uniqueQueries = [
        ...new Map(
            searchHistory
                .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                .map(item => [item.query, item])
        ).values()
    ].map(item => item.query);

    return uniqueQueries.slice(0, 5);
  }, [searchHistory]);

  useEffect(() => {
    clearSearchNotification();
  }, [clearSearchNotification]);
  
  useEffect(() => {
    const candidateIdFromUrl = searchParams.get('candidateId');
    if (candidateIdFromUrl && searchResult?.candidates) {
        const candidateToSelect = searchResult.candidates.find(c => c.id === candidateIdFromUrl);
        if (candidateToSelect) {
            setSelectedCandidate(candidateToSelect);
            const newUrl = window.location.pathname;
            window.history.replaceState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
        }
    }
  }, [searchParams, searchResult?.candidates, router]);


  const handleSubmit = (e: React.FormEvent) => {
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
  
  const handleProspectMoreClick = () => {
    prospectMore();
  };

  const handleSaveLead = async (candidate: ProspectCandidate, coords?: Coordenadas, contact?: FindContactOutput, sources?: FindSourcesOutput, cnae?: CnaeAnalysisOutput) => {
    if (!firestore) {
      toast({
        variant: 'destructive',
        title: 'Error de base de datos',
        description: 'No se ha podido conectar con Firestore.',
      });
      return;
    }
    
    setSavingStates(prev => ({...prev, [candidate.id]: true}));

    const newFuentes: Fuente[] = sources?.sources.map(s => ({
        id: uuidv4(),
        nombre: s.name,
        url: s.url
    })) || [];

    const newLead: Lead = {
        id: candidate.id,
        empresa: candidate.empresa,
        web: candidate.web || null,
        sector: candidate.types ? candidate.types.join(', ') : 'Desconocido',
        zona: 'Por determinar',
        direccion: candidate.address || null,
        coordenadas: coords || null,
        etapa: 'Nuevo',
        score: candidate.preliminaryScore,
        fuentes: newFuentes,
        enrichmentStatus: 'idle',
        icpFit: {
            madrid_operativo: { value: candidate.analysis.madrid_operativo },
            internacional: { value: candidate.analysis.international_shipping_signal },
            parcel_fit: { value: candidate.analysis.parcel_fit },
            volumen_estimado: { value: 'unknown' },
            exclusiones_detectadas: candidate.analysis.exclusiones_detectadas,
            gigante_obvio: candidate.analysis.gigante_obvio,
        },
        contactabilidad: {
            canales: {
                email_publico: { value: (contact?.emails && contact.emails.length > 0) ? 'true' : 'false' },
                telefono_publico: { value: (contact?.telefonos && contact.telefonos.length > 0) ? 'true' : 'false' },
            }
        },
        decision: {
            razon: candidate.analysis.why_this_lead,
            confianza: 'Media',
        },
        resumen: {
            que_hace: 'Análisis preliminar de la IA.',
            por_que_encaja: candidate.analysis.why_this_lead,
            riesgos: 'No se han evaluado riesgos profundos.'
        },
        logistica: {
            volumen_estimado_tier: { value: candidate.analysis.volumen_estimado_tier }
        },
        callPrep: {
            contacto_sugerido: contact?.contacto_sugerido ?? null,
            emails: contact?.emails ?? [],
            telefonos: contact?.telefonos ?? [],
        },
        cnaeAnalysis: cnae || null,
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
  const suggestions = searchResult?.suggestions;


  return (
    <Sheet open={!!selectedCandidate} onOpenChange={(isOpen) => !isOpen && setSelectedCandidate(null)}>
        <TooltipProvider>
            <div className="relative flex flex-col items-center justify-start min-h-[calc(100vh-140px)] w-full overflow-hidden p-4 md:p-8 pt-8 md:pt-16">
            <SearchBackground />
            <div className="relative z-10 flex flex-col items-center justify-center w-full h-full">
                <div className="w-full max-w-5xl">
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
                                suggestions={recentSearches}
                            />
                        </div>
                    </motion.div>
                )}

                {isSearching && (
                    <div className="flex flex-col items-center justify-center text-center gap-8 py-8">
                        <SearchPhasesAnimation />
                        <LoadingLines />
                         <p className="text-muted-foreground text-sm text-center -mt-4">
                            La IA está realizando un análisis profundo. Este proceso puede tardar varios minutos.
                        </p>
                    </div>
                )}

                {showResults && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="w-full"
                    >
                        <div className="mb-8 text-center">
                          <p className="text-muted-foreground">Resultados para:</p>
                          <h1 className="text-3xl font-bold tracking-tight text-foreground">
                            "{searchQuery?.query}"
                          </h1>
                        </div>

                        <DiagnosticsSummary report={report || null} />

                        <div className="mt-8">
                            <h2 className="text-2xl font-bold tracking-tight text-foreground mb-4">
                                Oportunidades Encontradas ({candidates?.length || 0})
                            </h2>
                            {showNoResultsMessage ? (
                                <div className="w-full text-center bg-card/50 border rounded-lg p-8">
                                    <p className="font-semibold text-lg flex items-center justify-center gap-2"><SearchIcon className='w-5 h-5'/> No se encontraron nuevos prospectos</p>
                                    
                                    {suggestions ? (
                                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 max-w-2xl mx-auto">
                                            <p className="text-sm text-muted-foreground italic mb-4">{suggestions.reasoning}</p>
                                            <h4 className="font-semibold text-foreground mb-3">Aquí tienes algunas ideas para probar:</h4>
                                            <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
                                                {suggestions.queries.map((q, i) => (
                                                    <Button 
                                                        key={i} 
                                                        variant="secondary" 
                                                        onClick={() => {
                                                            setQuery(q); // update search bar
                                                            startSearch({ query: q, region: 'Madrid' }); // start new search
                                                        }}
                                                    >
                                                        {q}
                                                    </Button>
                                                ))}
                                            </div>
                                        </motion.div>
                                    ) : (
                                        <p className="text-muted-foreground mt-1">Intenta con una búsqueda más amplia o con diferentes términos.</p>
                                    )}
                                </div>
                            ) : (
                                candidates && <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
                                    {candidates.map(candidate => (
                                        <CandidateCard 
                                            key={candidate.id} 
                                            candidate={candidate} 
                                            onSelect={() => setSelectedCandidate(candidate)}
                                            isSaved={savedLeads.includes(candidate.id)}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>

                        {report && report.rejectedLeads && report.rejectedLeads.length > 0 && (
                            <div className="mt-8">
                                <Accordion type="single" collapsible className="w-full bg-card/50 border rounded-xl">
                                    <AccordionItem value="item-1" className="border-b-0">
                                        <AccordionTrigger className="text-muted-foreground hover:text-foreground hover:no-underline px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <XCircle className="w-5 h-5" />
                                                <span className="font-semibold">Ver {report.rejectedCount} leads descartados por la IA</span>
                                            </div>
                                        </AccordionTrigger>
                                        <AccordionContent className="p-4 pt-0">
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                {report.rejectedLeads.map((rejected, index) => (
                                                    <RejectedLeadCard key={index} rejected={rejected} />
                                                ))}
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>
                                </Accordion>
                            </div>
                        )}
                        
                        <div className='text-center mt-8 space-y-4'>
                            <div className='flex items-center justify-center gap-4'>
                                <Button variant="outline" onClick={() => { clearSearch(); setQuery(''); setSelectedCandidate(null)}}>
                                    Nueva Búsqueda
                                </Button>
                                {searchResult && (
                                    <Button onClick={handleProspectMoreClick} disabled={isSearching}>
                                        <Sparkles className="w-4 h-4 mr-2" /> 
                                        {isSearching ? 'Buscando...' : 'Prospectar Más'}
                                    </Button>
                                )}
                            </div>
                             {isSearching && searchResult && (
                                <motion.div 
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="flex items-center justify-center text-sm text-muted-foreground"
                                >
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Buscando más prospectos...
                                </motion.div>
                            )}
                        </div>
                    </motion.div>
                )}

                    {searchError && !isSearching && (
                        <div className="w-full max-w-4xl mx-auto mt-12 text-center bg-destructive/10 border border-destructive/20 rounded-lg p-8">
                            <p className="font-semibold text-lg text-destructive">Error en la Búsqueda</p>
                            <div className="mt-4 text-xs text-left bg-destructive/5 p-4 rounded-md border border-destructive/20 font-mono text-destructive/80 overflow-x-auto">
                                <h4 className="font-sans font-bold text-destructive mb-2">Detalles del Error:</h4>
                                <pre className="whitespace-pre-wrap">
                                    {searchError}
                                </pre>
                            </div>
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
                onSave={(coords, contact, sources, cnae) => selectedCandidate && handleSaveLead(selectedCandidate, coords, contact, sources, cnae)}
                isSaving={selectedCandidate ? !!savingStates[selectedCandidate.id] : false}
                isSaved={selectedCandidate ? savedLeads.includes(selectedCandidate.id) : false}
            />
        </SheetContent>
    </Sheet>
  );
}

export default function SearchPageWrapper() {
    return (
      <Suspense fallback={<div className='flex items-center justify-center h-full'><Loader2 className='w-8 h-8 animate-spin' /></div>}>
        <SearchPage />
      </Suspense>
    );
  }

    