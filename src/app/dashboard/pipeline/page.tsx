
"use client";

import React, { useState, useMemo, useEffect, useTransition } from 'react';
import Link from 'next/link';
import type { Etapa, Lead, Fuente } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { 
    Phone, Mail, Globe, Save, Loader2, Edit,
    Building, Briefcase, BarChart, TrendingUp, TrendingDown, Shield, Handshake, Target,
    FileText, User, Users, Linkedin, Calendar, NotebookText, AlertTriangle, CheckCircle, XCircle, MoreHorizontal, Package, Plus, Sparkles, Info, Bot, PhoneOff, ArrowRight, ArrowLeft
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { IcpChecklistItem } from '../registros/page';
import { LEADS } from '@/lib/data';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { format, parseISO, isPast, isToday } from 'date-fns';
import { es } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { enrichLead } from '../registros/actions';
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
import { useFirestore } from '@/firebase';
import { doc, setDoc, updateDoc } from 'firebase/firestore';


const stageConfig: Record<Etapa, { title: string; color: string; icon: React.ElementType }> = {
  "Nuevo": { title: "Nuevos Leads", color: "cyan", icon: Target },
  "Investigando": { title: "Calificando", color: "purple", icon: NotebookText },
  "Contactado": { title: "Contactar", color: "amber", icon: Phone },
  "Reunión": { title: "Reunión", color: "blue", icon: Users },
  "Oportunidad": { title: "Oportunidad", color: "emerald", icon: Handshake },
  "Descartado": { title: "Cerrado", color: "zinc", icon: XCircle },
};

const stageColors: Record<string, { bg: string; text: string; border: string }> = {
  cyan: { bg: "bg-cyan-500/10", text: "text-cyan-500", border: "border-cyan-500" },
  purple: { bg: "bg-purple-500/10", text: "text-purple-500", border: "border-purple-500" },
  amber: { bg: "bg-amber-500/10", text: "text-amber-500", border: "border-amber-500" },
  blue: { bg: "bg-blue-500/10", text: "text-blue-500", border: "border-blue-500" },
  emerald: { bg: "bg-emerald-500/10", text: "text-emerald-600", border: "border-emerald-500" },
  zinc: { bg: "bg-zinc-500/10", text: "text-zinc-600", border: "border-zinc-500" },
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


const NextActionEditor = ({ lead, onUpdateLead, children }: { lead: Lead, onUpdateLead: (updatedLead: Lead) => void, children: React.ReactNode }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [actionText, setActionText] = useState(lead.proximaAccion?.texto || '');
    const [actionDate, setActionDate] = useState<Date | undefined>(lead.proximaAccion?.fecha ? parseISO(lead.proximaAccion.fecha) : undefined);
    const { toast } = useToast();
    const firestore = useFirestore();

    const handleSave = () => {
        if (!actionText || !actionDate) {
            toast({
                variant: 'destructive',
                title: 'Faltan datos',
                description: 'Por favor, define la acción y la fecha.',
            });
            return;
        }

        const proximaAccion = {
            texto: actionText,
            fecha: actionDate.toISOString(),
        };

        const updatedLead: Lead = {
            ...lead,
            proximaAccion,
        };
        onUpdateLead(updatedLead);

        if (firestore) {
          const leadRef = doc(firestore, 'leads', lead.id);
          updateDoc(leadRef, { proximaAccion });
        }


        toast({
            title: 'Acción actualizada',
            description: `Próxima acción para ${lead.empresa} guardada.`,
        });
        setIsOpen(false);
    };

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
                {children}
            </PopoverTrigger>
            <PopoverContent className="w-80 p-4" side="top" align="start">
                <div className="grid gap-4">
                    <h4 className="font-medium leading-none text-foreground">Editar Próxima Acción</h4>
                    <div className="space-y-2">
                        <label htmlFor="action-text" className="text-sm font-medium">Acción</label>
                        <Input 
                            id="action-text" 
                            placeholder="Ej: Llamada de seguimiento"
                            value={actionText}
                            onChange={(e) => setActionText(e.target.value)}
                        />
                    </div>
                    <div className="space-y-2">
                         <label htmlFor="action-date" className="text-sm font-medium">Fecha y Hora</label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    variant={"outline"}
                                    className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !actionDate && "text-muted-foreground"
                                    )}
                                >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {actionDate ? format(actionDate, "PPP", {locale: es}) : <span>Selecciona una fecha</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                                <CalendarComponent
                                    mode="single"
                                    selected={actionDate}
                                    onSelect={setActionDate}
                                    initialFocus
                                />
                            </PopoverContent>
                        </Popover>
                    </div>
                    <Button onClick={handleSave}>
                        <Save className="w-4 h-4 mr-2" /> Guardar
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    )
};

const ContactPopover = ({ lead, icon: Icon, type, value }: { lead: Lead; icon: React.ElementType; type: string; value?: string | null }) => {
    if (!value) return null;
    
    let href = value;
    if (type === 'tel' && value) href = `tel:${value}`;
    if (type === 'mailto' && value) href = `mailto:${value}`;
    if ((type === 'web' || type === 'linkedin') && value && !value.startsWith('http')) href = `https://${value}`;

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10">
                    <Icon className="w-4 h-4" />
                </Button>
            </PopoverTrigger>
            <PopoverContent side="top" align="center" className="w-auto p-3">
                <div className="text-center space-y-1">
                    <p className="text-sm font-semibold">{lead.callPrep.contacto_sugerido || lead.empresa}</p>
                    <a href={href} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline font-mono">
                        {value}
                    </a>
                </div>
            </PopoverContent>
        </Popover>
    );
};

const LeadCard = ({ lead, onSelect, onUpdateLead }: { lead: Lead, onSelect: (lead: Lead) => void, onUpdateLead: (lead: Lead) => void }) => {
  const scoreColor = lead.score >= 90 ? 'emerald' : lead.score >= 80 ? 'amber' : 'zinc';
  const stageConfigItem = stageConfig[lead.etapa] || stageConfig['Descartado'];
  const colors = stageColors[stageConfigItem.color];
  const nextActionDate = lead.proximaAccion?.fecha ? parseISO(lead.proximaAccion.fecha) : null;
  const isActionPast = nextActionDate && isPast(nextActionDate) && !isToday(nextActionDate) && lead.etapa !== 'Descartado';
  const isActionToday = nextActionDate && isToday(nextActionDate) && lead.etapa !== 'Descartado';


  return (
    <motion.div 
        layout
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        className={cn(
            "bg-card border-l-4 rounded-lg p-4 transition-all duration-200 group relative shadow-md hover:shadow-lg hover:-translate-y-0.5",
            colors.border
        )}
    >
        <div className="cursor-pointer" onClick={() => onSelect(lead)}>
            <div className="flex justify-between items-start">
                <p className="font-bold text-foreground group-hover:text-primary transition-colors pr-4 truncate flex-1">{lead.empresa}</p>
                <div className="flex items-center gap-2">
                    <span className={cn('text-sm font-bold', `text-${scoreColor}-500`)}>{lead.score}</span>
                </div>
            </div>
            
            <p className="text-xs text-muted-foreground italic mt-2 border-l-2 pl-2">
                "{lead.decision.razon}"
            </p>
            
            <div className="mt-4 space-y-2">
                <NextActionEditor lead={lead} onUpdateLead={onUpdateLead}>
                    <div className={cn("p-1.5 -m-1.5 rounded-md hover:bg-secondary", isActionPast ? 'bg-red-500/10' : isActionToday ? 'bg-blue-500/10' : '')}>
                        {lead.proximaAccion?.texto ? (
                            <div className="flex items-center gap-2 text-xs">
                                <CalendarIcon className={cn("w-3.5 h-3.5", isActionPast ? 'text-red-500' : isActionToday ? 'text-blue-500' : 'text-primary')} />
                                <span className={cn("font-semibold", isActionPast ? 'text-red-600' : isActionToday ? 'text-blue-600' : 'text-foreground')}>{lead.proximaAccion.texto}</span>
                                <span className={cn("font-medium", isActionPast ? 'text-red-500' : isActionToday ? 'text-blue-500' : 'text-muted-foreground')}>- {format(parseISO(lead.proximaAccion.fecha), "d MMM", { locale: es })}</span>
                            </div>
                        ) : (
                             <div className="flex items-center gap-2 text-xs text-amber-600 font-semibold">
                                <CalendarIcon className="w-3.5 h-3.5" />
                                <span>Definir próxima acción</span>
                            </div>
                        )}
                    </div>
                </NextActionEditor>
            </div>
        </div>
        <div className="border-t mt-3 pt-2 flex justify-end items-center gap-1" onClick={e => e.stopPropagation()}>
            <ContactPopover lead={lead} icon={Phone} type="tel" value={lead.datosOriginales?.telefono} />
            <ContactPopover lead={lead} icon={Mail} type="mailto" value={"contacto@placeholder.com"} />
            <ContactPopover lead={lead} icon={Globe} type="web" value={lead.web} />
            <ContactPopover lead={lead} icon={Linkedin} type="linkedin" value={lead.callPrep.linkedin_empresa} />
        </div>
    </motion.div>
  );
};

// -- Visual Components for LeadDetailPanel --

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
    // Animate from 0 to score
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

const InfoCard = ({ icon: Icon, title, children, className }: { icon: React.ElementType, title: string, children: React.ReactNode, className?: string }) => (
    <motion.div 
        className={cn("bg-card/80 border border-border rounded-xl p-4 shadow-sm", className)}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
    >
        <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
            <Icon className="w-5 h-5 text-primary" /> {title}
        </h3>
        {children}
    </motion.div>
);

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


const MetricItem = ({ label, value, fuente, isCurrency = false }: { label: string, value: number | string | undefined | null, fuente?: Fuente, isCurrency?: boolean }) => (
    <div className="flex justify-between items-center text-sm py-1.5">
        <p className="text-muted-foreground flex items-center">
            {label}
            {fuente && <SourcePopover fuente={fuente} />}
        </p>
        <div className="font-semibold text-foreground text-right">
            {typeof value === 'number' ? <AnimatedCounter to={value} isCurrency={isCurrency} /> : (value || <span className="text-muted-foreground/70">Desconocido</span>)}
        </div>
    </div>
);

const RiskMetricItem = ({ label, value, fuente, children }: { label: string, value?: React.ReactNode, fuente?: Fuente, children?: React.ReactNode }) => (
    <div className="flex justify-between items-center text-sm py-1.5">
        <p className="text-muted-foreground flex items-center">
            {label}
            {fuente && <SourcePopover fuente={fuente} />}
        </p>
        <div className="font-semibold text-foreground text-right">
            {children || value || <span className="text-muted-foreground/70">Desconocido</span>}
        </div>
    </div>
);

const LeadDetailPanel = ({lead, onUpdateLead, onSelect}: {lead: Lead | null, onUpdateLead: (updatedLead: Lead) => void, onSelect: (lead: Lead | null) => void}) => {
    const [newNote, setNewNote] = useState('');
    const { toast } = useToast();
    const [isEnriching, startEnrichTransition] = useTransition();
    const [isEnrichmentDone, setIsEnrichmentDone] = useState(false);
    const firestore = useFirestore();

    useEffect(() => {
      // Reset enrichment done state when lead changes
      setIsEnrichmentDone(false);
    }, [lead?.id]);


    if (!lead) return null;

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
          updateDoc(leadRef, { historial: updatedHistory });
        }


        setNewNote('');
        toast({
            title: 'Nota guardada',
            description: `Se ha añadido una nueva nota al historial de ${lead.empresa}.`,
        });
    };

    const handleEnrichLead = () => {
        startEnrichTransition(async () => {
            if (!lead) return;
            toast({
                title: "Iniciando análisis...",
                description: `La IA está investigando a ${lead.empresa}. Te avisaremos cuando haya terminado.`,
            });
            const result = await enrichLead({ empresa: lead.empresa, web: lead.web });
            if (result.data) {
                const enrichedData = result.data;
                const updatedLead: Lead = {
                    ...lead,
                    ...enrichedData,
                    enriquecidoEn: new Date().toISOString(),
                    etapa: lead.etapa === 'Nuevo' ? 'Investigando' : lead.etapa,
                };
                
                if (firestore) {
                    const leadRef = doc(firestore, 'leads', lead.id);
                    setDoc(leadRef, updatedLead, { merge: true }).then(() => {
                        onUpdateLead(updatedLead);
                        setIsEnrichmentDone(true);
                         toast({
                            title: "¡Análisis completado!",
                            description: `${lead.empresa} ha sido enriquecido con éxito.`,
                        });
                    });
                } else {
                     onUpdateLead(updatedLead);
                     setIsEnrichmentDone(true);
                     toast({
                        title: "¡Análisis completado!",
                        description: `${lead.empresa} ha sido enriquecido con éxito.`,
                    });
                }


            } else {
                 toast({
                    variant: 'destructive',
                    title: 'Error en el análisis',
                    description: result.error,
                });
            }
        });
    };


    const fin = lead.metricasFinancieras;
    const risk = lead.metricasRiesgo;
    const findSource = (dato: string) => lead.fuentes?.find(f => f.dato.toLowerCase() === dato.toLowerCase());
    
    return (
        <div className="h-full flex flex-col bg-secondary/30">
            <AnimatePresence>
            {lead && (
                <motion.div 
                    key={lead.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="h-full flex flex-col"
                >
                    <SheetHeader className="p-4 border-b bg-card/95 backdrop-blur-sm sticky top-0 z-10">
                        <div className="flex justify-between items-start">
                            <div>
                                <SheetTitle className="text-xl font-bold">{lead.empresa}</SheetTitle>
                                <a href={lead.web && lead.web.startsWith('http') ? lead.web : `https://${lead.web}`} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline flex items-center gap-1">
                                    {lead.web} <Globe className="w-3 h-3" />
                                </a>
                                {lead.enriquecidoEn && (
                                    <div className='mt-2 text-xs flex items-center gap-2 text-emerald-600 font-semibold bg-emerald-500/10 px-2 py-1 rounded-full'>
                                        <Bot className='w-3.5 h-3.5'/>
                                        <span>Analizado por IA • {format(parseISO(lead.enriquecidoEn), "d MMM yyyy", { locale: es })}</span>
                                    </div>
                                )}
                            </div>
                            <div className="text-center">
                                <div className={cn("text-3xl font-bold", lead.score > 89 ? 'text-emerald-500' : lead.score > 79 ? 'text-amber-500' : 'text-zinc-500')}>
                                    <AnimatedCounter to={lead.score} />
                                </div>
                                <div className="text-xs font-semibold text-muted-foreground">SCORE</div>
                            </div>
                        </div>
                         <div className="flex items-center gap-2 pt-2">
                             <Button onClick={handleEnrichLead} disabled={isEnriching} size="sm">
                                {isEnriching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                                {lead.enriquecidoEn ? 'Volver a enriquecer' : 'Enriquecer con IA'}
                            </Button>
                         </div>
                    </SheetHeader>
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                        <InfoCard icon={FileText} title="Resumen Ejecutivo IA">
                            <p className="text-sm text-muted-foreground">{lead.resumen.que_hace || 'Análisis pendiente'}</p>
                            <ul className="space-y-2 text-sm mt-3">
                                <li className='flex items-start gap-2'><CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" /><span className='font-semibold'>Encaja:</span> {lead.resumen.por_que_encaja || 'Análisis pendiente'}</li>
                                <li className='flex items-start gap-2'><AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" /><span className='font-semibold'>Riesgos:</span> {lead.resumen.riesgos || 'Análisis pendiente'}</li>
                            </ul>
                        </InfoCard>

                        <InfoCard icon={Target} title="ICP Fit (Checklist)">
                            <div className="space-y-1.5">
                                <IcpChecklistItem label="Ubicación Madrid (Operativa)" value={lead.icpFit.madrid_operativo} />
                                <IcpChecklistItem label="Actividad Internacional" value={lead.icpFit.internacional} />
                                <IcpChecklistItem label="Formato Parcel (&lt;25kg)" value={lead.icpFit.parcel_fit} />
                                <IcpChecklistItem label="Volumen &gt;50/día (Estimado)" value={lead.icpFit.volumen_estimado} />
                            </div>
                        </InfoCard>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <InfoCard icon={BarChart} title="Salud Financiera">
                                <MetricItem label="Facturación Anual" value={fin?.facturacionAnual || lead.facturacionAnual} fuente={findSource('Facturacion Anual')} isCurrency />
                                <MetricItem label="Beneficio Neto" value={fin?.resultadoEjercicio} fuente={findSource('Resultado Ejercicio')} isCurrency />
                                <MetricItem label="Activo Total" value={fin?.activoTotal} fuente={findSource('Activo Total')} isCurrency />
                                <MetricItem label="Patrimonio Neto" value={fin?.patrimonioNeto} fuente={findSource('Patrimonio Neto')} isCurrency />
                                <MetricItem label="Deuda Financiera" value={fin?.deudaFinanciera} fuente={findSource('Deuda Financiera')} isCurrency />
                                <div className="flex justify-between items-center text-sm py-1.5">
                                    <p className="text-muted-foreground">Crec. Ventas</p>
                                    <TrendIndicator value={fin?.crecimientoVentas} />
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
                                    {(risk?.impagosRegistrados?.existe === undefined) ? <span className='text-muted-foreground/70'>Desconocido</span> : risk?.impagosRegistrados?.existe ? <XCircle className="text-red-500"/> : <CheckCircle className="text-emerald-500"/>}
                                </RiskMetricItem>
                            </InfoCard>
                        </div>

                        <InfoCard icon={Handshake} title="Inteligencia de Contacto">
                             <div className="p-3 bg-secondary/50 rounded-lg border space-y-3 text-sm">
                                <div>
                                    <p className="text-muted-foreground flex items-center gap-1"><User className="w-4 h-4"/> Posible Contacto Objetivo:</p>
                                    <p className="font-semibold text-foreground text-base">{lead.callPrep.contacto_sugerido || 'Análisis pendiente'}</p>
                                </div>
                                 {lead.callPrep.linkedinDirectivos && lead.callPrep.linkedinDirectivos.length > 0 && (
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
                                    <p className='text-sm text-foreground/90'>{lead.callPrep.guion || 'Guion pendiente de generar por la IA.'}</p>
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
                </motion.div>
             )}
             </AnimatePresence>
        </div>
    );
};

const CallMode = ({ lead, onSaveAndNext, onExit, queuePosition, queueLength }: { lead: Lead, onSaveAndNext: (leadId: string, note: string) => void, onExit: () => void, queuePosition: number, queueLength: number }) => {
    const [note, setNote] = useState('');
    const { toast } = useToast();

    const handleSave = () => {
        if (!note.trim()) {
            toast({
                variant: 'destructive',
                title: 'Nota vacía',
                description: 'Añade una nota antes de continuar.'
            });
            return;
        }
        onSaveAndNext(lead.id, note);
        setNote('');
    };

    return (
        <div className="flex flex-col h-full bg-gradient-to-br from-background to-secondary/30 p-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className='flex justify-between items-start mb-6'>
                <div>
                    <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                        <Phone className="w-6 h-6 text-primary animate-pulse" /> Modo Llamadas
                    </h2>
                    <p className='text-muted-foreground'>Focus mode para máxima productividad.</p>
                </div>
                <Button variant="ghost" onClick={onExit}>
                    <PhoneOff className="w-4 h-4 mr-2" /> Salir del modo
                </Button>
            </div>

            {/* Content */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1">
                {/* Left Panel - Info & Script */}
                <div className="flex flex-col gap-6">
                    <div className="bg-card/80 border rounded-xl p-6 shadow-sm">
                        <div className='flex justify-between items-start'>
                           <div>
                                <h3 className="text-xl font-bold text-foreground">{lead.empresa}</h3>
                                <p className="text-sm text-muted-foreground">{lead.sector} - {lead.zona}</p>
                           </div>
                           <div className={cn("text-2xl font-bold", lead.score > 89 ? 'text-emerald-500' : lead.score > 79 ? 'text-amber-500' : 'text-zinc-500')}>
                               {lead.score}
                           </div>
                        </div>
                        <div className="mt-4 flex items-center gap-2">
                            <ContactPopover lead={lead} icon={Phone} type="tel" value={lead.datosOriginales?.telefono} />
                            <ContactPopover lead={lead} icon={Mail} type="mailto" value={"contacto@placeholder.com"} />
                            <ContactPopover lead={lead} icon={Globe} type="web" value={lead.web} />
                            <ContactPopover lead={lead} icon={Linkedin} type="linkedin" value={lead.callPrep.linkedin_empresa} />
                        </div>
                    </div>
                     <div className="bg-card/80 border border-dashed border-primary/30 rounded-xl p-6 shadow-sm flex-1">
                        <h4 className='font-semibold text-primary mb-2 text-lg'>Guion de Llamada Rápido</h4>
                        <p className='text-foreground/90 whitespace-pre-wrap'>{lead.callPrep.guion || 'Guion pendiente de generar por la IA.'}</p>
                    </div>
                </div>
                 {/* Right Panel - Notes */}
                <div className="flex flex-col">
                     <div className="bg-card/80 border rounded-xl p-6 shadow-sm flex-1 flex flex-col">
                        <h4 className="font-semibold text-foreground mb-3 text-lg">Notas de la Llamada</h4>
                        <Textarea 
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            className="w-full bg-secondary/50 border-border rounded-lg p-3 text-base flex-1" 
                            placeholder="Escribe aquí el resultado de la llamada, acuerdos, próxima acción..."
                        />
                    </div>
                </div>
            </div>

             {/* Footer */}
            <div className="mt-6 flex justify-between items-center">
                 <p className='text-sm font-semibold text-muted-foreground'>Lead {queuePosition} de {queueLength}</p>
                 <div className='flex items-center gap-3'>
                    <Button variant="secondary" onClick={handleSave}>
                        <Save className="w-4 h-4 mr-2"/> Guardar y Reprogramar
                    </Button>
                    <Button onClick={handleSave} className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20">
                        Guardar y Siguiente <ArrowRight className="w-4 h-4 ml-2"/>
                    </Button>
                 </div>
            </div>
        </div>
    )
}


export default function PipelinePage() {
  const pipelineStages: Etapa[] = ["Nuevo", "Investigando", "Contactado", "Reunión", "Oportunidad", "Descartado"];
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const firestore = useFirestore();

  const [isCallMode, setIsCallMode] = useState(false);
  const [callQueue, setCallQueue] = useState<Lead[]>([]);
  const [currentCallIndex, setCurrentCallIndex] = useState(0);

  useEffect(() => {
    // Simulate fetching data
    setLeads(LEADS);
    setIsLoading(false);
  }, []);

  const handleUpdateLead = (updatedLead: Lead) => {
    setLeads(prevLeads => prevLeads.map(l => l.id === updatedLead.id ? updatedLead : l));
    if (selectedLead && selectedLead.id === updatedLead.id) {
        setSelectedLead(updatedLead); // Keep the panel open with updated info
    }
  };

  const startCallMode = () => {
    const leadsToCall = leads
        .filter(lead => lead.etapa !== 'Descartado' && lead.etapa !== 'Oportunidad' && lead.proximaAccion?.fecha)
        .sort((a, b) => new Date(a.proximaAccion!.fecha).getTime() - new Date(b.proximaAccion!.fecha).getTime());

    if (leadsToCall.length === 0) {
        alert("No hay leads con acciones programadas para llamar.");
        return;
    }

    setCallQueue(leadsToCall);
    setCurrentCallIndex(0);
    setIsCallMode(true);
  };

  const handleSaveAndNext = (leadId: string, note: string) => {
    const updatedHistory = [
        ...(callQueue[currentCallIndex].historial || []),
        { fecha: new Date().toISOString(), usuario: 'Álvaro', nota: note }
    ];
    
    const updatedLead = { 
        ...callQueue[currentCallIndex], 
        historial: updatedHistory 
    };

    handleUpdateLead(updatedLead);
     if (firestore) {
        const leadRef = doc(firestore, 'leads', updatedLead.id);
        updateDoc(leadRef, { historial: updatedHistory });
     }

    if (currentCallIndex < callQueue.length - 1) {
        setCurrentCallIndex(prev => prev + 1);
    } else {
        alert("¡Has terminado la cola de llamadas!");
        setIsCallMode(false);
    }
  };

  if (isCallMode) {
      if (callQueue.length === 0) return null;
      const currentLead = callQueue[currentCallIndex];
      return (
          <CallMode 
              lead={currentLead}
              onSaveAndNext={handleSaveAndNext}
              onExit={() => setIsCallMode(false)}
              queuePosition={currentCallIndex + 1}
              queueLength={callQueue.length}
          />
      )
  }
  
  return (
    <Sheet open={!!selectedLead} onOpenChange={(open) => !open && setSelectedLead(null)}>
        <div className="h-[calc(100vh-140px)] flex flex-col animate-in fade-in duration-500">
            <div className="px-2 pb-4 flex justify-between items-center">
                 <h2 className="text-xl font-semibold text-foreground">Flujo de Ventas</h2>
                 <Button onClick={startCallMode} className="bg-primary/90 hover:bg-primary">
                    <Phone className="w-4 h-4 mr-2" /> Modo Llamadas
                 </Button>
            </div>
            <div className="flex-1 overflow-x-auto pb-4">
              <div className="flex gap-4 min-w-max px-2 h-full">
                {isLoading ? (
                     <div className='w-full flex items-center justify-center gap-2 text-muted-foreground'>
                        <Loader2 className="w-6 h-6 animate-spin" />
                        <span>Cargando leads...</span>
                    </div>
                ) : (
                pipelineStages.map((etapa) => {
                  const stageLeads = (leads || []).filter(l => l.etapa === etapa);
                  const config = stageConfig[etapa] || stageConfig['Descartado'];
                  const colors = stageColors[config.color];
                  
                  return (
                    <div key={etapa} className="w-80 flex-shrink-0 flex flex-col">
                      <div className={cn("flex justify-between items-center mb-4 px-2 pb-2 border-b-2", colors.border)}>
                        <h3 className={`font-bold uppercase text-sm tracking-wider flex items-center gap-2 ${colors.text}`}>
                          <config.icon className="w-4 h-4" />
                          {config.title}
                        </h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${colors.bg} ${colors.text}`}>{stageLeads.length}</span>
                      </div>
                      <div className='px-2 mb-3'>
                         <p className="text-lg font-bold text-foreground/90">{stageLeads.length} leads</p>
                         <p className="text-xs text-muted-foreground -mt-1">en esta etapa</p>
                      </div>

                       <div className="space-y-3 h-full overflow-y-auto custom-scrollbar pr-2 pb-10 bg-secondary/30 rounded-lg p-2">
                        <AnimatePresence>
                            {stageLeads.length > 0 ? (
                                stageLeads.map(lead => (
                                    <LeadCard key={lead.id} lead={lead} onSelect={setSelectedLead} onUpdateLead={handleUpdateLead} />
                                ))
                            ) : (
                              <div className="text-center text-xs text-muted-foreground py-10 px-4">
                                Arrastra un lead aquí o cambia su etapa para añadirlo.
                              </div>
                            )}
                        </AnimatePresence>
                        <Button variant="ghost" className='w-full text-muted-foreground hover:text-primary mt-2'>
                            <Plus className="w-4 h-4 mr-2"/> Añadir lead
                        </Button>
                      </div>
                    </div>
                  )
                }))}
              </div>
            </div>
        </div>
        <SheetContent className="w-full sm:max-w-2xl p-0 bg-card border-l overflow-hidden">
            <LeadDetailPanel lead={selectedLead} onUpdateLead={handleUpdateLead} onSelect={setSelectedLead} />
        </SheetContent>
    </Sheet>
  );
}

