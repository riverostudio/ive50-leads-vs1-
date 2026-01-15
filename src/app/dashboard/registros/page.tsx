
'use client';

import React, { useState, useEffect, useMemo, Suspense, useTransition } from 'react';
import { useSearchParams } from 'next/navigation';
import type { Lead, Etapa, ZonaMadrid, Fuente } from '@/lib/types';
import {
  Check,
  ChevronRight,
  Globe,
  Bot,
  Package,
  Building,
  Car,
  Clock,
  Loader2,
  MapPin,
  FileText,
  Briefcase,
  GitBranch,
  Database,
  PlusCircle,
  Sparkles,
  MoreHorizontal,
  BarChart,
  Shield,
  Handshake,
  User,
  NotebookText,
  AlertTriangle,
  CheckCircle,
  Save,
  Users,
  Linkedin,
  Calendar,
  XCircle,
  Target,
  Phone,
  Mail,
  TrendingUp,
  TrendingDown,
  Info,
  Warehouse,
  Truck,
  Code,
  Languages,
  MousePointerClick,
  Filter,
  X,
  ChevronLeft
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { enrichLead, runLeadSummary } from './actions';
import { StyledCard } from '@/components/ui/styled-card';
import { Skeleton } from '@/components/ui/skeleton';
import { LEADS } from '@/lib/data';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ETAPAS, ZONAS } from '@/lib/data';
import { motion } from 'framer-motion';
import { Textarea } from '@/components/ui/textarea';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useFirestore } from '@/firebase';
import { doc, setDoc, collection } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Slider } from '@/components/ui/slider';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-mobile';


const stageConfig: Record<Etapa, { title: string; color: string }> = {
  "Nuevo": { title: "Nuevos Leads", color: "cyan" },
  "Investigando": { title: "Calificando", color: "purple" },
  "Contactado": { title: "Llamar Hoy", color: "amber" },
  "Reunión": { title: "Seguimiento", color: "blue" },
  "Oportunidad": { title: "Oportunidad", color: "emerald" },
  "Descartado": { title: "Cerrado", color: "zinc" },
};

const stageColors: Record<string, { bg: string; text: string; border: string }> = {
  cyan: { bg: "bg-cyan-500/10", text: "text-cyan-600", border: "border-cyan-500" },
  purple: { bg: "bg-purple-500/10", text: "text-purple-600", border: "border-purple-500" },
  amber: { bg: "bg-amber-500/10", text: "text-amber-600", border: "border-amber-500" },
  blue: { bg: "bg-blue-500/10", text: "text-blue-600", border: "border-blue-500" },
  emerald: { bg: "bg-emerald-500/10", text: "text-emerald-600", border: "border-emerald-500" },
  zinc: { bg: "bg-zinc-500/10", text: "text-zinc-600", border: "border-zinc-500" },
};

const StageSelector = ({ lead, onUpdateLead, children }: { lead: Lead, onUpdateLead: (lead: Lead) => void, children?: React.ReactNode }) => {
    const config = stageConfig[lead.etapa] || stageConfig['Descartado'];
    const colors = stageColors[config.color];
    const firestore = useFirestore();

    const handleSelectStage = (etapa: Etapa) => {
        const updatedLead = { ...lead, etapa };
        onUpdateLead(updatedLead);
        // Save change to Firestore non-blockingly
        if (firestore) {
            const leadRef = doc(firestore, 'leads', lead.id);
            setDoc(leadRef, { etapa }, { merge: true });
        }
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                {children ? children : (
                    <Button variant="outline" size="sm" className={cn("text-xs font-semibold", colors.bg, colors.text, colors.border)}>
                        {lead.etapa}
                    </Button>
                )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {ETAPAS.map((etapa) => (
                    <DropdownMenuItem key={etapa} onClick={() => handleSelectStage(etapa)}>
                        {etapa}
                        {lead.etapa === etapa && <Check className="w-4 h-4 ml-auto" />}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
};


export const IcpChecklistItem = ({
  label,
  value,
}: {
  label: string;
  value: boolean | 'unknown';
}) => {
  const statusClasses = {
    true: 'bg-emerald-500/10 text-emerald-600',
    false: 'bg-red-500/10 text-red-600',
    unknown: 'bg-amber-500/10 text-amber-600',
  };
  const statusText = {
    true: 'Sí',
    false: 'No',
    unknown: '?',
  };

  return (
    <div
      className={cn(
        'flex items-center justify-between p-2 rounded-lg text-sm',
        statusClasses[String(value) as keyof typeof statusClasses]
      )}
    >
      <span className="font-medium">{label}</span>
      <span className="font-bold text-xs px-2 py-1 rounded-full bg-background/50">
        {statusText[String(value) as keyof typeof statusText]}
      </span>
    </div>
  );
};


const AnimatedCounter = ({ to, isCurrency = false, className }: { to: number; isCurrency?: boolean; className?: string }) => {
    const [count, setCount] = useState(0);
  
    useEffect(() => {
      let startTimestamp: number | null = null;
      const duration = 1200;
  
      const step = (timestamp: number) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        setCount(progress * to);
  
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
            setCount(to);
        }
      };
      requestAnimationFrame(step);
    }, [to]);
  
    const formatNumber = (num: number) => {
        if (isCurrency) {
            return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(num);
        }
        return new Intl.NumberFormat('es-ES').format(parseFloat(num.toFixed(0)));
    }

    return <span className={className}>{formatNumber(count)}</span>;
};


const AddLeadForm = ({ onOpenChange, onAddLead }: { onOpenChange: (open: boolean) => void, onAddLead: (newLead: Lead) => void }) => {
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const firestore = useFirestore();

  const [empresa, setEmpresa] = useState('');
  const [web, setWeb] = useState('');
  const [sector, setSector] = useState('');
  const [zona, setZona] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empresa || !web) {
      toast({
        variant: 'destructive',
        title: 'Campos requeridos',
        description: 'El nombre de la empresa y la web son obligatorios.',
      });
      return;
    }
    
    startTransition(() => {
      toast({
        title: "Analizando empresa...",
        description: `La IA está investigando a ${empresa}. Te avisaremos cuando termine.`,
      });

      enrichLead({ empresa, web, sector, zona: zona as any } as Lead).then(result => {
        if (result.error) {
            toast({
                variant: 'destructive',
                title: 'Error en el análisis',
                description: result.error,
            });
        } else if (result.data && firestore) {
            const newLead: Lead = {
                id: uuidv4(),
                empresa,
                web,
                sector: sector || result.data.sector || 'Desconocido',
                zona: zona || result.data.zona || 'Otro',
                etapa: 'Nuevo',
                score: 0,
                ...result.data,
                enriquecidoEn: new Date().toISOString(),
            };

            const leadsCollection = collection(firestore, 'leads');
            const leadDocRef = doc(leadsCollection, newLead.id);
            
            setDoc(leadDocRef, newLead).then(() => {
                toast({
                    variant: 'default',
                    title: "¡Lead enriquecido y guardado!",
                    description: `${empresa} ha sido añadido a tus registros con un score de ${newLead.score}.`,
                });
                onAddLead(newLead);
                onOpenChange(false);
            }).catch(error => {
                toast({
                    variant: 'destructive',
                    title: 'Error al guardar',
                    description: 'No se pudo guardar el lead en la base de datos.',
                });
            });
        }
      });
    });
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 py-4">
        <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="empresa" className="text-right">Empresa</Label>
            <Input id="empresa" value={empresa} onChange={(e) => setEmpresa(e.target.value)} className="col-span-3" placeholder="Nombre de la empresa" required/>
        </div>
        <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="web" className="text-right">Web</Label>
            <Input id="web" value={web} onChange={(e) => setWeb(e.target.value)} className="col-span-3" placeholder="ejemplo.com" required/>
        </div>
        <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="sector" className="text-right">Sector</Label>
            <Input id="sector" value={sector} onChange={(e) => setSector(e.target.value)} className="col-span-3" placeholder="Opcional (Ej: Moda, Cosmética...)" />
        </div>
        <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="zona" className="text-right">Zona</Label>
            <Input id="zona" value={zona} onChange={(e) => setZona(e.target.value)} className="col-span-3" placeholder="Opcional (Ej: Fuenlabrada, Centro...)" />
        </div>
        <DialogFooter>
            <Button type="submit" disabled={isPending}>
                {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                Guardar y Analizar
            </Button>
        </DialogFooter>
    </form>
  )
}

const InfoCard = ({ icon: Icon, title, children, className }: { icon: React.ElementType, title: string, children: React.ReactNode, className?: string }) => (
    <StyledCard className={cn("p-4", className)}>
        <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
            <Icon className="w-5 h-5 text-primary" /> {title}
        </h3>
        {children}
    </StyledCard>
);

const TrendIndicator = ({ value }: { value: number | undefined }) => {
    if (value === undefined || value === null) return <span className="text-muted-foreground">-</span>;
    const isPositive = value >= 0;
    const Icon = isPositive ? TrendingUp : TrendingDown;
    const color = isPositive ? 'text-emerald-500' : 'text-red-500';
  
    return (
      <span className={cn("flex items-center font-semibold", color)}>
        <Icon className="w-4 h-4 mr-1" /> {value.toFixed(2)}%
      </span>
    );
};

const RiskGauge = ({ score }: { score: number | undefined }) => {
    if (score === undefined || score === null) return <div className='text-center text-muted-foreground'>N/A</div>;
    const [animatedScore, setAnimatedScore] = useState(0);
    useEffect(() => {
        const animation = requestAnimationFrame(() => setAnimatedScore(score));
        return () => cancelAnimationFrame(animation);
    }, [score]);

    const rotation = (animatedScore / 100) * 180 - 90;
    let color = 'hsl(var(--primary))';
    if (animatedScore < 40) color = 'hsl(var(--destructive))';
    else if (animatedScore < 70) color = '#f59e0b'; // amber-500
  
    return (
        <div className="relative w-40 h-20 mx-auto">
            <div className="absolute inset-0 overflow-hidden rounded-t-full">
                <div className="absolute w-full h-full bg-muted rounded-t-full"></div>
                <div className="absolute w-full h-full bg-gradient-to-r from-emerald-500 via-amber-500 to-red-500 rounded-t-full opacity-70"></div>
            </div>
            <motion.div 
                className="absolute bottom-0 left-1/2 w-1 h-1/2 bg-foreground origin-bottom"
                initial={{ transform: 'translateX(-50%) rotate(-90deg)' }}
                animate={{ transform: `translateX(-50%) rotate(${rotation}deg)` }}
                transition={{ type: "spring", stiffness: 100, damping: 15 }}
            >
                <div className='absolute -top-1 -left-1 w-3 h-3 rounded-full bg-foreground border-2 border-card'></div>
            </motion.div>
            <div className="absolute bottom-0 left-0 right-0 h-4 bg-card"></div>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-center">
                <div className="text-2xl font-bold" style={{ color }}><AnimatedCounter to={score} /></div>
                <div className="text-xs text-muted-foreground uppercase">Riesgo</div>
            </div>
        </div>
    );
};

const SourcePopover = ({ fuente }: { fuente: Fuente }) => (
    <Popover>
        <PopoverTrigger asChild>
            <button className="ml-1 text-muted-foreground hover:text-primary transition-colors">
                <Info className="w-3 h-3" />
            </button>
        </PopoverTrigger>
        <PopoverContent className="w-80 text-sm">
            <div className="grid gap-4">
                <div className="space-y-2">
                    <h4 className="font-medium leading-none">Fuente del Dato</h4>
                    <p className="text-xs text-muted-foreground">
                        Información verificada por la IA.
                    </p>
                </div>
                <div className="grid gap-2">
                    <div className="grid grid-cols-3 items-center gap-4">
                        <span className="col-span-1 font-semibold text-xs">Dato</span>
                        <span className="col-span-2 text-xs">{fuente.dato}</span>
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                        <span className="col-span-1 font-semibold text-xs">Fuente</span>
                        <span className="col-span-2 text-xs">{fuente.nombre}</span>
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                        <span className="col-span-1 font-semibold text-xs">URL</span>
                        <a href={fuente.url} target="_blank" rel="noopener noreferrer" className="col-span-2 text-xs text-primary hover:underline truncate">
                            {fuente.url}
                        </a>
                    </div>
                </div>
            </div>
        </PopoverContent>
    </Popover>
);

const DataPoint = ({ label, value, icon: Icon, fuente }: { label: string; value: string | React.ReactNode; icon: React.ElementType, fuente?: Fuente }) => {
  if (!value && typeof value !== 'number') return null;
  return (
    <div className="flex items-start gap-3 text-sm">
      <Icon className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
      <div className="flex-1">
        <span className="text-muted-foreground">{label}:</span>{' '}
        <span className="font-semibold text-foreground">{value}</span>
        {fuente && <SourcePopover fuente={fuente} />}
      </div>
    </div>
  );
};


const MetricItem = ({ label, value, fuente, isCurrency = false }: { label: string, value: number | string | undefined | null, fuente?: Fuente, isCurrency?: boolean }) => (
    <div className="flex justify-between items-center text-sm py-1.5 border-b border-border/50">
        <p className="text-muted-foreground flex items-center">
            {label}
            {fuente && <SourcePopover fuente={fuente} />}
        </p>
        <div className="font-semibold text-foreground text-right">
            {typeof value === 'number' ? <AnimatedCounter to={value} isCurrency={isCurrency} /> : (value || <span className="text-muted-foreground/70">N/A</span>)}
        </div>
    </div>
);

const RiskMetricItem = ({ label, value, fuente, children }: { label: string, value?: React.ReactNode, fuente?: Fuente, children?: React.ReactNode }) => (
    <div className="flex justify-between items-center text-sm py-1.5 border-b border-border/50">
        <p className="text-muted-foreground flex items-center">
            {label}
            {fuente && <SourcePopover fuente={fuente} />}
        </p>
        <div className="font-semibold text-foreground text-right">
            {children || value || <span className="text-muted-foreground/70">N/A</span>}
        </div>
    </div>
);


const LeadDetail = ({ lead, onUpdateLead, onClose }: { lead: Lead | null, onUpdateLead: (lead: Lead) => void, onClose?: () => void }) => {
    const [newNote, setNewNote] = useState('');
    const { toast } = useToast();
    const [isEnriching, setIsEnriching] = useState(false);
    const [isEnrichmentDone, setIsEnrichmentDone] = useState(false);
    const [enrichmentError, setEnrichmentError] = useState<string | null>(null);
    const firestore = useFirestore();
    const isMobile = useIsMobile();
    const [isReportOpen, setIsReportOpen] = useState(false);
    const [reportContent, setReportContent] = useState('');
    const [isReportLoading, setIsReportLoading] = useState(false);


    useEffect(() => {
        setIsEnrichmentDone(false);
        setEnrichmentError(null);
    }, [lead?.id]);

    if (!lead) {
        return (
        <div className="w-full h-full hidden md:flex items-center justify-center text-muted-foreground bg-secondary/20">
            <div className="text-center">
            <Database className="w-12 h-12 mx-auto mb-2" />
            <p>Selecciona un lead para ver los detalles</p>
            </div>
        </div>
        );
    }

    const scoreColor = lead.score >= 90 ? 'emerald' : lead.score >= 80 ? 'amber' : 'zinc';

    const handleSaveNote = () => {
        if (!newNote.trim()) {
            toast({
                variant: 'destructive',
                title: 'Nota vacía',
                description: 'Por favor, escribe algo en la nota.',
            });
            return;
        }

        const updatedHistory = [
            ...(lead.historial || []),
            {
                fecha: new Date().toISOString(),
                usuario: 'Álvaro', // Assuming current user
                nota: newNote,
            }
        ];
        
        const updatedLead = { ...lead, historial: updatedHistory };
        onUpdateLead(updatedLead);
        
        if (firestore) {
            const leadRef = doc(firestore, 'leads', lead.id);
            setDoc(leadRef, { historial: updatedHistory }, { merge: true });
        }

        setNewNote('');
        toast({
            title: 'Nota guardada',
            description: `Se ha añadido una nueva nota al historial de ${lead.empresa}.`,
        });
    };

    const handleEnrichLead = () => {
        if (!lead) return;

        setIsEnriching(true);
        toast({
            title: "Iniciando análisis...",
            description: `La IA está investigando a ${lead.empresa}. Te avisaremos cuando termine.`,
        });

        enrichLead(lead).then(result => {
            if (result.data) {
                const enrichedData = result.data;
                const updatedLead: Lead = {
                    ...lead,
                    ...enrichedData,
                    enriquecidoEn: new Date().toISOString(),
                    etapa: lead.etapa === 'Nuevo' ? 'Investigando' : lead.etapa,
                    reporteIA: '', // Clear old report
                };

                const processUpdate = () => {
                    onUpdateLead(updatedLead);
                    setIsEnrichmentDone(true); 
                    toast({
                        title: "¡Análisis completado!",
                        description: `${lead.empresa} ha sido enriquecido con éxito.`,
                    });
                };

                if (firestore) {
                    const leadRef = doc(firestore, 'leads', lead.id);
                    setDoc(leadRef, updatedLead, { merge: true }).then(processUpdate);
                } else {
                    processUpdate();
                }
            } else {
                setEnrichmentError(result.error || 'Ocurrió un error desconocido.');
            }
        }).finally(() => {
            setIsEnriching(false);
        });
    };
    
    const handleViewReport = async () => {
        if (!lead) return;
        setIsReportOpen(true);
        
        if (lead.reporteIA) {
            setReportContent(lead.reporteIA);
            return;
        }

        setIsReportLoading(true);
        const result = await runLeadSummary(lead);
        if (result.data) {
            setReportContent(result.data);
            // The action already saves it, but we can also update local state
            const updatedLead = { ...lead, reporteIA: result.data };
            onUpdateLead(updatedLead);
        } else {
            setReportContent(`Error al generar el informe: ${result.error}`);
        }
        setIsReportLoading(false);
    };

    const fin = lead.metricasFinancieras;
    const risk = lead.metricasRiesgo;
    const evid = lead.evidencias;
    const logist = lead.logistica;

    const findSource = (dato: string) => lead.fuentes?.find(f => f.dato.toLowerCase() === dato.toLowerCase());

  return (
    <div className="h-full flex flex-col bg-secondary/30">
      {/* Header */}
      <div className="p-4 md:p-6 border-b border-border bg-card">
        <div className="flex justify-between items-start">
          <div className='flex-1'>
            {isMobile && onClose && (
                <Button variant="ghost" size="sm" onClick={onClose} className='-ml-2 mb-2'>
                    <ChevronLeft className='w-4 h-4 mr-1' />
                    Volver a la lista
                </Button>
            )}
            {lead.enriquecidoEn && (
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <div className='mb-2 text-xs flex items-center gap-2 text-emerald-600 font-semibold bg-emerald-500/10 px-2 py-1 rounded-full w-fit cursor-default'>
                                <Bot className='w-3.5 h-3.5'/>
                                <span>Analizado por IA</span>
                                <Info className='w-3 h-3 text-emerald-600/70' />
                            </div>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Analizado el {format(parseISO(lead.enriquecidoEn), "d MMM yyyy, HH:mm", { locale: es })}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            )}
            <h2 className="text-xl md:text-2xl font-bold text-foreground">
              {lead.empresa}
            </h2>
            <a
              href={lead.web && !lead.web.startsWith('http') ? `https://${lead.web}`: lead.web}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-primary hover:underline flex items-center gap-1"
            >
              {lead.web} <Globe className="w-3 h-3" />
            </a>
          </div>
          <div className="text-center ml-4">
            <p
              className={cn(
                'text-3xl md:text-4xl font-bold',
                `text-${scoreColor}-500`
              )}
            >
              {lead.score}
            </p>
            <p className="text-xs text-muted-foreground font-semibold">
              SCORE
            </p>
          </div>
        </div>
        <div className="flex items-center flex-wrap gap-2 mt-4 text-sm">
           <StageSelector lead={lead} onUpdateLead={onUpdateLead} />
          <span className="px-2 py-1 bg-secondary rounded-md font-semibold text-xs md:text-sm">
            {lead.sector}
          </span>
          <span className="px-2 py-1 bg-secondary rounded-md font-semibold text-xs md:text-sm">
            {lead.zona}
          </span>
          <div className="ml-auto flex gap-2">
            {lead.enriquecidoEn && (
              <Button variant="outline" onClick={handleViewReport} size="sm">
                  <FileText className="mr-2 h-4 w-4" />
                  Ver Informe IA
              </Button>
            )}
            <Button onClick={handleEnrichLead} disabled={isEnriching} size="sm">
                  {isEnriching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                  {lead.enriquecidoEn ? 'Volver a enriquecer' : 'Enriquecer con IA'}
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-6 space-y-4 md:space-y-6">
        <InfoCard icon={FileText} title="Resumen Ejecutivo IA">
            <p className="text-sm text-muted-foreground">{lead.resumen?.que_hace || 'Análisis pendiente'}</p>
            <ul className="space-y-2 text-sm mt-3">
                <li className='flex items-start gap-2'><CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" /><span className='font-semibold'>Encaja:</span> {lead.resumen?.por_que_encaja || 'Análisis pendiente'}</li>
                <li className='flex items-start gap-2'><AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" /><span className='font-semibold'>Riesgos:</span> {lead.resumen?.riesgos || 'Análisis pendiente'}</li>
            </ul>
        </InfoCard>

        <InfoCard icon={Target} title="ICP Fit (Checklist)">
            <div className="space-y-1.5">
                <IcpChecklistItem label="Ubicación Madrid (Operativa)" value={lead.icpFit?.madrid_operativo ?? 'unknown'} />
                <IcpChecklistItem label="Actividad Internacional" value={lead.icpFit?.internacional ?? 'unknown'} />
                <IcpChecklistItem label="Formato Parcel (&lt;25kg)" value={lead.icpFit?.parcel_fit ?? 'unknown'} />
                <IcpChecklistItem label="Volumen &gt;50/día (Estimado)" value={lead.icpFit?.volumen_estimado ?? 'unknown'} />
            </div>
        </InfoCard>

         <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
            <InfoCard icon={MousePointerClick} title="Evidencias Digitales">
                <div className="space-y-2">
                    <DataPoint icon={Code} label="Stack E-commerce" value={evid?.stack_ecommerce || 'No detectado'} />
                    <DataPoint icon={Languages} label="Idiomas Web" value={evid?.idiomas?.join(', ') || 'N/A'} />
                    <DataPoint icon={Globe} label="Página de Envíos" value={evid?.shipping_page ? 'Sí' : 'No'} />
                    <DataPoint icon={Package} label="Página de Devoluciones" value={evid?.returns_page ? 'Sí' : 'No'} />
                    <DataPoint icon={Truck} label="Ofrece Tracking" value={evid?.tracking ? 'Sí' : 'No'} />
                    <DataPoint icon={Warehouse} label="Ofertas Empleo Logístico" value={evid?.señales_almacen ? 'Sí' : 'No'} />
                    <DataPoint icon={Handshake} label="Partner 3PL Detectado" value={evid?.partner_3pl ? 'Sí' : 'No'} />
                </div>
            </InfoCard>
            <InfoCard icon={GitBranch} title="Análisis Logístico">
                 <div className="space-y-2">
                    <DataPoint icon={TrendingUp} label="Volumen Estimado" value={logist?.volumen_estimado_tier || 'unknown'} />
                    <DataPoint icon={Users} label="Tipo de Cliente" value={logist?.tipo_cliente || 'N/A'} />
                    <DataPoint icon={MapPin} label="Destino Probable" value={logist?.destino_probable || 'N/A'} />
                    <DataPoint icon={Package} label="Producto Probable" value={logist?.producto_probable || 'N/A'} />
                    <DataPoint icon={AlertTriangle} label="Red Flags Logísticas" value={logist?.red_flags || 'Ninguna'} />
                </div>
            </InfoCard>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
            <InfoCard icon={BarChart} title="Salud Financiera">
                <MetricItem label="Facturación Anual" value={fin?.facturacionAnual ?? lead.facturacionAnual} fuente={findSource('Facturacion Anual')} isCurrency />
                <MetricItem label="Beneficio Neto" value={fin?.resultadoEjercicio} fuente={findSource('Resultado Ejercicio')} isCurrency />
                <MetricItem label="EBITDA" value={fin?.ebitda} fuente={findSource('EBITDA')} isCurrency />
                <MetricItem label="Activo Total" value={fin?.activoTotal} fuente={findSource('Activo Total')} isCurrency />
                <MetricItem label="Patrimonio Neto" value={fin?.patrimonioNeto} fuente={findSource('Patrimonio Neto')} isCurrency />
                <MetricItem label="Deuda Financiera" value={fin?.deudaFinanciera} fuente={findSource('Deuda Financiera')} isCurrency />
                <MetricItem label="Fondo de Maniobra" value={fin?.fondoManiobra} fuente={findSource('Fondo Maniobra')} isCurrency />

                <div className="flex justify-between items-center text-sm py-1.5 border-b border-border/50">
                    <p className="text-muted-foreground flex items-center">Crec. Ventas {findSource('Crecimiento Ventas') && <SourcePopover fuente={findSource('Crecimiento Ventas')!} />}</p>
                    <TrendIndicator value={fin?.crecimientoVentas} />
                </div>
                 <div className="flex justify-between items-center text-sm py-1.5">
                    <p className="text-muted-foreground flex items-center">Crec. Beneficios {findSource('Crecimiento Beneficios') && <SourcePopover fuente={findSource('Crecimiento Beneficios')!} />}</p>
                    <TrendIndicator value={fin?.crecimientoBeneficios} />
                </div>
            </InfoCard>
            <InfoCard icon={Shield} title="Indicadores de Riesgo">
                <div className="mb-2">
                     <RiskGauge score={risk?.ratingPredictivo} />
                </div>
                <RiskMetricItem label="Límite Crédito Rec." fuente={findSource('Limite Credito Recomendado')}>
                    <span className="font-bold text-emerald-500"><AnimatedCounter to={risk?.limiteCreditoRecomendado || 0} isCurrency/></span>
                </RiskMetricItem>
                <RiskMetricItem label="Retraso Pago (Paydex)" fuente={findSource('Paydex')}>
                    <span>{risk?.paydex || 'N/A'} días</span>
                </RiskMetricItem>
                <RiskMetricItem label="Impagos Registrados" fuente={findSource('Impagos Registrados')}>
                    {(risk?.impagosRegistrados?.existe === undefined) ? <span className='text-muted-foreground/70'>N/A</span> : risk?.impagosRegistrados?.existe ? <XCircle className="text-red-500"/> : <CheckCircle className="text-emerald-500"/>}
                </RiskMetricItem>
                 <RiskMetricItem label="Reclamaciones Adm." fuente={findSource('Reclamaciones Administrativas')}>
                    {(risk?.reclamacionesAdministrativas === undefined) ? <span className='text-muted-foreground/70'>N/A</span> : risk?.reclamacionesAdministrativas ? <XCircle className="text-red-500"/> : <CheckCircle className="text-emerald-500"/>}
                </RiskMetricItem>
            </InfoCard>
        </div>

        <InfoCard icon={Handshake} title="Inteligencia de Contacto">
             <div className="p-3 bg-secondary/50 rounded-lg border space-y-3 text-sm">
                <div>
                    <p className="text-muted-foreground flex items-center gap-1"><User className="w-4 h-4"/> Posible Contacto Objetivo:</p>
                    <p className="font-semibold text-foreground text-base">{lead.callPrep?.contacto_sugerido || 'Análisis pendiente'}</p>
                </div>
                 {lead.callPrep?.linkedinDirectivos && lead.callPrep.linkedinDirectivos.length > 0 && (
                    <div>
                        <p className="text-muted-foreground flex items-center gap-1"><Linkedin className="w-4 h-4"/> Perfiles de Directivos:</p>
                        <div className="flex flex-wrap gap-2 mt-1">
                            {lead.callPrep.linkedinDirectivos.map((url, i) => (
                                <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="text-xs px-2 py-1 rounded bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 font-semibold">Perfil {i+1}</a>
                            ))}
                        </div>
                    </div>
                )}
                <div className="p-3 bg-background rounded-lg border border-dashed border-primary/50">
                    <h5 className='font-semibold text-primary mb-1'>Guion de Llamada Rápido</h5>
                    <p className='text-sm text-foreground/90'>{lead.callPrep?.guion || 'Guion pendiente de generar por la IA.'}</p>
                </div>
            </div>
        </InfoCard>
        
        <InfoCard icon={NotebookText} title="Historial y Notas">
            <div className="space-y-3">
                <div className="space-y-2">
                     <Textarea 
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        className="w-full bg-secondary/50 border-border rounded-lg p-2 text-sm" 
                        rows={3} 
                        placeholder="Añadir notas de la llamada, próxima acción..."
                    />
                    <Button onClick={handleSaveNote} size="sm" className="w-full">
                        <Save className="w-4 h-4 mr-2" /> Guardar Nota
                    </Button>
                </div>
                
                {(lead.historial && lead.historial.length > 0) ? (
                    <div className="space-y-3 max-h-60 overflow-y-auto custom-scrollbar pr-2">
                        {lead.historial.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()).map((item, index) => (
                            <div key={index} className="text-sm p-3 rounded-lg border bg-card/80">
                                <p className="font-semibold text-foreground whitespace-pre-wrap">{item.nota}</p>
                                <p className="text-xs text-muted-foreground mt-2 flex items-center gap-2">
                                    <User className="w-3 h-3" /> {item.usuario}
                                    <span className="text-muted-foreground/50">•</span>
                                    <Calendar className="w-3 h-3" /> {format(parseISO(item.fecha), "d MMM yyyy, HH:mm", { locale: es })}
                                </p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-sm text-center text-muted-foreground italic py-4">
                        No hay acciones previas.
                    </div>
                )}
            </div>
        </InfoCard>
      </div>

        <Dialog open={isReportOpen} onOpenChange={setIsReportOpen}>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle className="text-2xl">Informe de Inteligencia: {lead.empresa}</DialogTitle>
                    <DialogDescription>
                        Este es el análisis generado por la IA basado en la información pública disponible.
                    </DialogDescription>
                </DialogHeader>
                <div className="prose prose-sm dark:prose-invert max-w-none max-h-[60vh] overflow-y-auto custom-scrollbar pr-4">
                    {isReportLoading ? (
                        <div className="flex items-center justify-center h-40">
                            <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        </div>
                    ) : (
                        <div dangerouslySetInnerHTML={{ __html: reportContent.replace(/### /g, '<h3>').replace(/\n/g, '<br />').replace(/\* /g, '<li>') }} />
                    )}
                </div>
                <DialogFooter>
                    <Button onClick={() => setIsReportOpen(false)}>Cerrar</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>


       <AlertDialog open={isEnrichmentDone} onOpenChange={setIsEnrichmentDone}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>¡Análisis Completado!</AlertDialogTitle>
                    <AlertDialogDescription>
                        El perfil de <span className='font-bold text-foreground'>{lead.empresa}</span> ha sido enriquecido con éxito por la IA.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogAction onClick={() => setIsEnrichmentDone(false)}>Ver Lead Actualizado</AlertDialogAction>
                    <AlertDialogCancel>Cerrar</AlertDialogCancel>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={!!enrichmentError} onOpenChange={(open) => !open && setEnrichmentError(null)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Error en el Análisis</AlertDialogTitle>
                    <AlertDialogDescription>
                        <div>La IA no pudo completar el enriquecimiento para <span className='font-bold text-foreground'>{lead.empresa}</span>.</div>
                        <div className='mt-2 text-xs bg-destructive/10 p-2 rounded-md font-mono'>{enrichmentError}</div>
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setEnrichmentError(null)}>Cerrar</AlertDialogCancel>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>

    </div>
  );
};

const FilterPanel = ({ filters, setFilters, onClear }: { filters: any, setFilters: (filters: any) => void, onClear: () => void}) => {
  
  const handleScoreChange = (value: number[]) => {
    setFilters({ ...filters, scoreRange: value });
  };
  
  const handleStageChange = (stage: Etapa) => {
    const newStages = filters.stages.includes(stage)
      ? filters.stages.filter((s: Etapa) => s !== stage)
      : [...filters.stages, stage];
    setFilters({ ...filters, stages: newStages });
  };
  
  const handleZoneChange = (zone: ZonaMadrid) => {
    const newZones = filters.zones.includes(zone)
      ? filters.zones.filter((z: ZonaMadrid) => z !== zone)
      : [...filters.zones, zone];
    setFilters({ ...filters, zones: newZones });
  };
  
  const activeFilterCount =
    (filters.enrichmentStatus !== 'all' ? 1 : 0) +
    (filters.scoreRange[0] !== 0 || filters.scoreRange[1] !== 100 ? 1 : 0) +
    (filters.stages.length > 0 ? 1 : 0) +
    (filters.zones.length > 0 ? 1 : 0);


  return (
    <Accordion type="single" collapsible className="w-full bg-card border rounded-xl px-4">
      <AccordionItem value="filters" className="border-b-0">
        <AccordionTrigger className="py-3 hover:no-underline">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Filter className="w-4 h-4" />
            Filtros Avanzados
            {activeFilterCount > 0 && (
                <span className="px-2 py-0.5 bg-primary text-primary-foreground text-xs rounded-full">{activeFilterCount}</span>
            )}
          </div>
        </AccordionTrigger>
        <AccordionContent className="pb-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Filtro Estado IA */}
            <div className='space-y-2'>
              <Label className='text-sm font-semibold'>Estado IA</Label>
              <RadioGroup 
                value={filters.enrichmentStatus} 
                onValueChange={(value) => setFilters({...filters, enrichmentStatus: value})}
                className='flex space-x-2'
              >
                  <div className='flex items-center space-x-1'>
                    <RadioGroupItem value="all" id="r-all"/>
                    <Label htmlFor="r-all" className='text-xs'>Todos</Label>
                  </div>
                  <div className='flex items-center space-x-1'>
                    <RadioGroupItem value="enriched" id="r-enriched"/>
                    <Label htmlFor="r-enriched" className='text-xs'>Enriquecidos</Label>
                  </div>
                  <div className='flex items-center space-x-1'>
                    <RadioGroupItem value="pending" id="r-pending"/>
                    <Label htmlFor="r-pending" className='text-xs'>Pendientes</Label>
                  </div>
              </RadioGroup>
            </div>
            
            {/* Filtro Rango Score */}
            <div className='space-y-2 col-span-1 md:col-span-2 lg:col-span-1'>
               <Label className='text-sm font-semibold'>Score: <span className='font-bold text-primary'>{filters.scoreRange[0]} - {filters.scoreRange[1]}</span></Label>
               <Slider
                  value={filters.scoreRange}
                  onValueChange={handleScoreChange}
                  min={0}
                  max={100}
                  step={5}
               />
            </div>

            {/* Filtro Etapas */}
            <div className='space-y-2'>
              <Label className='text-sm font-semibold'>Etapa Pipeline</Label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className='w-full justify-between'>
                    <span>{filters.stages.length > 0 ? `${filters.stages.length} seleccionadas` : 'Seleccionar Etapas'}</span>
                    <ChevronRight className='w-4 h-4'/>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className='w-56'>
                  {ETAPAS.map(stage => (
                    <DropdownMenuCheckboxItem
                      key={stage}
                      checked={filters.stages.includes(stage)}
                      onSelect={(e) => e.preventDefault()}
                      onCheckedChange={() => handleStageChange(stage)}
                    >
                      {stage}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            
            {/* Filtro Zonas */}
             <div className='space-y-2'>
              <Label className='text-sm font-semibold'>Zona Geográfica</Label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className='w-full justify-between'>
                    <span>{filters.zones.length > 0 ? `${filters.zones.length} seleccionadas` : 'Seleccionar Zonas'}</span>
                    <ChevronRight className='w-4 h-4'/>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className='w-56'>
                  {ZONAS.map(zone => (
                    <DropdownMenuCheckboxItem
                      key={zone}
                      checked={filters.zones.includes(zone)}
                      onSelect={(e) => e.preventDefault()}
                      onCheckedChange={() => handleZoneChange(zone)}
                    >
                      {zone}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

          </div>
          {activeFilterCount > 0 && (
             <div className='mt-4 flex justify-end'>
                <Button variant="ghost" size="sm" onClick={onClear} className='text-xs text-muted-foreground'>
                  <X className='w-3 h-3 mr-1'/> Limpiar filtros
                </Button>
             </div>
          )}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}


function RegistrosPage() {
  const searchParams = useSearchParams();
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const isMobile = useIsMobile();

  const defaultFilters = {
    enrichmentStatus: 'all',
    scoreRange: [0, 100],
    stages: [] as Etapa[],
    zones: [] as ZonaMadrid[],
  };
  const [filters, setFilters] = useState(defaultFilters);


  useEffect(() => {
    // Simulate fetching data
    setLeads(LEADS);
    setIsLoading(false);
  }, []);

  const handleUpdateLead = (updatedLead: Lead) => {
    setLeads(prevLeads => prevLeads.map(l => l.id === updatedLead.id ? updatedLead : l));
    if (selectedLeadId === updatedLead.id) {
        setSelectedLeadId(updatedLead.id); // Forces re-render of detail view
    }
  };

  const handleAddLead = (newLead: Lead) => {
    setLeads(prevLeads => [newLead, ...prevLeads]);
    setSelectedLeadId(newLead.id);
  }

  useEffect(() => {
    const leadId = searchParams.get('id');
    if (leadId) {
      setSelectedLeadId(leadId);
    } else if (leads && leads.length > 0 && !selectedLeadId && !isMobile) {
      // Automatically select the first lead if none is selected on desktop
      const sortedLeads = [...leads].sort((a, b) => b.score - a.score);
      setSelectedLeadId(sortedLeads[0].id);
    }
  }, [searchParams, leads, selectedLeadId, isMobile]);

  const filteredLeads = useMemo(() => {
    if (!leads) return [];
    
    return leads
      .filter(lead => {
        // Text search
        if (searchTerm && !(
          lead.empresa.toLowerCase().includes(searchTerm.toLowerCase()) ||
          lead.sector.toLowerCase().includes(searchTerm.toLowerCase())
        )) return false;

        // Enrichment status
        if (filters.enrichmentStatus === 'enriched' && !lead.enriquecidoEn) return false;
        if (filters.enrichmentStatus === 'pending' && lead.enriquecidoEn) return false;

        // Score range
        if (lead.score < filters.scoreRange[0] || lead.score > filters.scoreRange[1]) return false;

        // Stages
        if (filters.stages.length > 0 && !filters.stages.includes(lead.etapa)) return false;
        
        // Zones
        if (filters.zones.length > 0 && !filters.zones.includes(lead.zona)) return false;

        return true;
      })
      .sort((a, b) => b.score - a.score);
      
  }, [searchTerm, leads, filters]);

  const selectedLead = useMemo(() => {
    if (!leads) return null;
    return leads.find((lead) => lead.id === selectedLeadId) || null;
  }, [selectedLeadId, leads]);

  const handleSelectLead = (leadId: string) => {
    setSelectedLeadId(leadId);
  }

  return (
    <div className={cn("flex h-[calc(100vh-140px)] animate-in fade-in duration-500", isMobile && selectedLeadId ? 'overflow-hidden' : '')}>
      {/* Left Panel: List */}
      <div className={cn(
        "w-full md:max-w-sm border-r border-border flex-col",
        isMobile && selectedLeadId ? 'hidden' : 'flex'
      )}>
        <div className="p-4 border-b border-border space-y-3">
          <div className="flex items-center gap-2">
            <Input
              placeholder="Buscar por empresa o sector..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1"
            />
            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
              <DialogTrigger asChild>
                  <Button variant="outline" size="icon" className="shrink-0">
                      <PlusCircle className="h-4 w-4" />
                  </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[480px]">
                  <DialogHeader>
                      <DialogTitle>Añadir y Analizar Empresa</DialogTitle>
                      <DialogDescription>
                          Introduce la web de la empresa. La IA se encargará de investigar, analizar y rellenar todos los datos.
                      </DialogDescription>
                  </DialogHeader>
                  <AddLeadForm onOpenChange={setIsFormOpen} onAddLead={handleAddLead}/>
              </DialogContent>
            </Dialog>
          </div>
          <FilterPanel filters={filters} setFilters={setFilters} onClear={() => setFilters(defaultFilters)} />
        </div>
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {isLoading && (
            <div className='p-4 space-y-3'>
              {Array.from({length: 10}).map((_, i) => <Skeleton key={i} className='h-16 w-full rounded-lg' />)}
            </div>
          )}
          {filteredLeads.map((lead) => {
            const scoreColor =
              lead.score >= 90
                ? 'emerald'
                : lead.score >= 80
                ? 'amber'
                : 'zinc';
            const isActive = lead.id === selectedLeadId;

            return (
              <div
                key={lead.id}
                role="button"
                tabIndex={0}
                onClick={() => handleSelectLead(lead.id)}
                onKeyDown={(e) => e.key === 'Enter' && handleSelectLead(lead.id)}
                className={cn(
                  'w-full text-left p-4 border-b border-border transition-colors group relative cursor-pointer',
                  isActive && !isMobile
                    ? `bg-${scoreColor}-500/10`
                    : 'hover:bg-secondary/50'
                )}
              >
                <div className="flex justify-between items-start">
                  <p
                    className={cn(
                      'font-bold text-foreground',
                      isActive && !isMobile && `text-${scoreColor}-600`
                    )}
                  >
                    {lead.empresa}
                  </p>
                  <span
                    className={cn(
                      'font-bold text-lg',
                      `text-${scoreColor}-500`
                    )}
                  >
                    {lead.score}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{lead.sector}</p>
                <div className='absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity' onClick={(e) => e.stopPropagation()}>
                    <StageSelector lead={lead} onUpdateLead={handleUpdateLead}>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground">
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </StageSelector>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Panel: Detail */}
      <div className={cn("flex-1", isMobile ? 'absolute inset-0 bg-background' : '', !selectedLeadId && isMobile ? 'hidden' : '')}>
        {isLoading && !selectedLead ? (
             <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                    <Loader2 className="w-12 h-12 mx-auto mb-2 animate-spin" />
                    <p>Cargando datos...</p>
                </div>
            </div>
        ) : (
            <LeadDetail 
                lead={selectedLead} 
                onUpdateLead={handleUpdateLead} 
                onClose={() => setSelectedLeadId(null)}
            />
        )}
      </div>
    </div>
  );
}

export default function RegistrosPageWrapper() {
  return (
    <Suspense fallback={<div className='flex items-center justify-center h-full'><Loader2 className='w-8 h-8 animate-spin' /></div>}>
      <RegistrosPage />
    </Suspense>
  );
}

    