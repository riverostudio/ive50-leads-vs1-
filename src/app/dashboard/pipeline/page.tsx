
"use client";

import React, { useState, useMemo, useEffect, useTransition, useRef } from 'react';
import Link from 'next/link';
import type { Etapa, Lead, Fuente } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { 
    Phone, Mail, Globe, Save, Loader2, Edit,
    Building, Briefcase, BarChart, TrendingUp, TrendingDown, Shield, Handshake, Target,
    FileText, User, Users, Linkedin, Calendar, NotebookText, AlertTriangle, CheckCircle, XCircle, MoreHorizontal, Package, Plus, Sparkles, Info, Bot, PhoneOff, ArrowRight, ArrowLeft, Archive
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { format, parseISO, isPast, isToday } from 'date-fns';
import { es } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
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
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { doc, setDoc, updateDoc, collection } from 'firebase/firestore';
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
import { v4 as uuidv4 } from 'uuid';


const stageConfig: Record<Etapa, { title: string; color: string; icon: React.ElementType }> = {
  "Nuevo": { title: "Nuevos Leads", color: "cyan", icon: Target },
  "Investigando": { title: "Calificando", color: "purple", icon: NotebookText },
  "Contactado": { title: "Contactar", color: "amber", icon: Phone },
  "Reunión": { title: "Reunión", color: "blue", icon: Users },
  "Oportunidad": { title: "Oportunidad", color: "emerald", icon: Handshake },
  "Descartado": { title: "Descartado", color: "zinc", icon: XCircle },
  "Archivado": { title: "Archivados", color: "slate", icon: Archive },
};

const stageColors: Record<string, { bg: string; text: string; border: string }> = {
  cyan: { bg: "bg-cyan-500/10", text: "text-cyan-500", border: "border-cyan-500" },
  purple: { bg: "bg-purple-500/10", text: "text-purple-500", border: "border-purple-500" },
  amber: { bg: "bg-amber-500/10", text: "text-amber-500", border: "border-amber-500" },
  blue: { bg: "bg-blue-500/10", text: "text-blue-500", border: "border-blue-500" },
  emerald: { bg: "bg-emerald-500/10", text: "text-emerald-600", border: "border-emerald-500" },
  zinc: { bg: "bg-zinc-500/10", text: "text-zinc-600", border: "border-zinc-500" },
  slate: { bg: "bg-slate-500/10", text: "text-slate-600", border: "border-slate-500" },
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
                    <p className="text-sm font-semibold">{lead.callPrep?.contacto_sugerido || lead.empresa}</p>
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
    <div 
        className={cn(
            "bg-card border-l-4 rounded-lg p-4 transition-all duration-200 group relative shadow-md",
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
                "{lead.decision?.razon}"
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
            <ContactPopover lead={lead} icon={Phone} type="tel" value={"911234567"} />
            <ContactPopover lead={lead} icon={Mail} type="mailto" value={"contacto@placeholder.com"} />
            <ContactPopover lead={lead} icon={Globe} type="web" value={lead.web} />
            <ContactPopover lead={lead} icon={Linkedin} type="linkedin" value={lead.callPrep?.linkedin_empresa} />
        </div>
    </div>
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

const RatingCircle = ({ score }: { score: number | undefined }) => {
    if (score === undefined || score === null) {
      return (
        <div className="flex items-center justify-center w-32 h-32 mx-auto my-4 text-muted-foreground bg-secondary/50 rounded-full">
          N/A
        </div>
      );
    }
    const circumference = 2 * Math.PI * 45; // radius is 45
    const offset = circumference - (score / 100) * circumference;

    let color = 'text-emerald-500';
    let ringColor = 'stroke-emerald-500';
    if (score < 40) {
      color = 'text-red-500';
      ringColor = 'stroke-red-500';
    } else if (score < 70) {
      color = 'text-amber-500';
      ringColor = 'stroke-amber-500';
    }

    return (
      <div className="relative w-32 h-32 mx-auto my-4">
        <svg className="w-full h-full" viewBox="0 0 100 100">
          {/* Background circle */}
          <circle
            className="stroke-current text-border"
            strokeWidth="8"
            cx="50"
            cy="50"
            r="45"
            fill="transparent"
          ></circle>
          {/* Progress circle */}
          <motion.circle
            className={cn("transform -rotate-90 origin-center", ringColor)}
            strokeWidth="8"
            strokeLinecap="round"
            cx="50"
            cy="50"
            r="45"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1, ease: "easeOut" }}
          ></motion.circle>
        </svg>
        <div className={cn("absolute inset-0 flex flex-col items-center justify-center", color)}>
          <span className="text-4xl font-bold tracking-tighter">
            <AnimatedCounter to={score} />
          </span>
          <span className="text-xs font-semibold uppercase -mt-1">Rating</span>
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


const MetricItem = ({ label, value, isCurrency = false }: { label: string, value: number | string | undefined | null, isCurrency?: boolean }) => (
    <div className="flex justify-between items-center text-sm py-1.5">
        <p className="text-muted-foreground flex items-center">
            {label}
        </p>
        <div className="font-semibold text-foreground text-right">
            {typeof value === 'number' ? <AnimatedCounter to={value} isCurrency={isCurrency} /> : (value || <span className="text-muted-foreground/70">Desconocido</span>)}
        </div>
    </div>
);

const RiskMetricItem = ({ label, value, children }: { label: string, value?: React.ReactNode, children?: React.ReactNode }) => (
    <div className="flex justify-between items-center text-sm py-1.5">
        <p className="text-muted-foreground flex items-center">
            {label}
        </p>
        <div className="font-semibold text-foreground text-right">
            {children || value || <span className="text-muted-foreground/70">Desconocido</span>}
        </div>
    </div>
);

const IcpChecklistItem = ({
  label,
  value,
}: {
  label: string;
  value: 'true' | 'false' | 'unknown';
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
        statusClasses[value as keyof typeof statusClasses]
      )}
    >
      <span className="font-medium">{label}</span>
      <span className="font-bold text-xs px-2 py-1 rounded-full bg-background/50">
        {statusText[value as keyof typeof statusText]}
      </span>
    </div>
  );
};

const LeadDetailPanel = ({lead, onUpdateLead, onSelect}: {lead: Lead | null, onUpdateLead: (updatedLead: Lead) => void, onSelect: (lead: Lead | null) => void}) => {
    const [newNote, setNewNote] = useState('');
    const { toast } = useToast();
    const firestore = useFirestore();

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

    const fin = lead.metricasFinancieras;
    const risk = lead.metricasRiesgo;
    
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
                            </div>
                            <div className="text-center">
                                <div className={cn("text-3xl font-bold", lead.score > 89 ? 'text-emerald-500' : lead.score > 79 ? 'text-amber-500' : 'text-zinc-500')}>
                                    <AnimatedCounter to={lead.score} />
                                </div>
                                <div className="text-xs font-semibold text-muted-foreground">SCORE</div>
                            </div>
                        </div>
                    </SheetHeader>
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                        <InfoCard icon={FileText} title="Resumen Ejecutivo">
                            <p className="text-sm text-muted-foreground">{lead.resumen?.que_hace || 'No disponible'}</p>
                            <ul className="space-y-2 text-sm mt-3">
                                <li className='flex items-start gap-2'><CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" /><span className='font-semibold'>Encaja:</span> {lead.resumen?.por_que_encaja || 'No disponible'}</li>
                                <li className='flex items-start gap-2'><AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" /><span className='font-semibold'>Riesgos:</span> {lead.resumen?.riesgos || 'No disponible'}</li>
                            </ul>
                        </InfoCard>

                        <InfoCard icon={Target} title="ICP Fit (Checklist)">
                            <div className="space-y-1.5">
                                <IcpChecklistItem label="Ubicación Madrid (Operativa)" value={(lead.icpFit?.madrid_operativo?.value ?? 'unknown') as 'true'|'false'|'unknown'} />
                                <IcpChecklistItem label="Actividad Internacional" value={(lead.icpFit?.internacional?.value ?? 'unknown') as 'true'|'false'|'unknown'} />
                                <IcpChecklistItem label="Formato Parcel (&lt;25kg)" value={(lead.icpFit?.parcel_fit?.value ?? 'unknown') as 'true'|'false'|'unknown'} />
                                <IcpChecklistItem label="Volumen >50/día (Estimado)" value={(lead.icpFit?.volumen_estimado?.value ?? 'unknown') as 'true'|'false'|'unknown'} />
                            </div>
                        </InfoCard>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <InfoCard icon={BarChart} title="Salud Financiera">
                                <MetricItem label="Facturación Anual" value={fin?.facturacionAnual?.value || lead.facturacionAnual} isCurrency />
                                <MetricItem label="Beneficio Neto" value={fin?.resultadoEjercicio?.value} isCurrency />
                                <MetricItem label="Activo Total" value={fin?.activoTotal?.value} isCurrency />
                                <MetricItem label="Patrimonio Neto" value={fin?.patrimonioNeto?.value} isCurrency />
                                <MetricItem label="Deuda Financiera" value={fin?.deudaFinanciera?.value} isCurrency />
                                <div className="flex justify-between items-center text-sm py-1.5">
                                    <p className="text-muted-foreground">Crec. Ventas</p>
                                    <TrendIndicator value={fin?.crecimientoVentas?.value} />
                                </div>
                            </InfoCard>
                            <InfoCard icon={Shield} title="Indicadores de Riesgo">
                                <RatingCircle score={risk?.ratingPredictivo?.value} />
                                <RiskMetricItem label="Rating Predictivo">
                                    <span className="font-bold">{risk?.ratingPredictivo?.value || 'N/A'}</span>
                                </RiskMetricItem>
                                <RiskMetricItem label="Límite Crédito Rec.">
                                    <span className="font-bold text-emerald-500"><AnimatedCounter to={risk?.limiteCreditoRecomendado?.value || 0} isCurrency/></span>
                                </RiskMetricItem>
                                <RiskMetricItem label="Retraso Pago (Paydex)">
                                    <span>{risk?.paydex?.value || 'N/A'} días</span>
                                </RiskMetricItem>
                                <RiskMetricItem label="Impagos Registrados">
                                    {(risk?.impagosRegistrados?.value?.existe === undefined) ? <span className='text-muted-foreground/70'>Desconocido</span> : risk?.impagosRegistrados?.value?.existe ? <XCircle className="text-red-500"/> : <CheckCircle className="text-emerald-500"/>}
                                </RiskMetricItem>
                            </InfoCard>
                        </div>

                        <InfoCard icon={Handshake} title="Inteligencia de Contacto">
                             <div className="p-3 bg-secondary/50 rounded-lg border space-y-3 text-sm">
                                <div>
                                    <p className="text-muted-foreground flex items-center gap-1"><User className="w-4 h-4"/> Posible Contacto Objetivo:</p>
                                    <p className="font-semibold text-foreground text-base">{lead.callPrep?.contacto_sugerido || 'No disponible'}</p>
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
                                    <p className='text-sm text-foreground/90'>{lead.callPrep?.guion || 'No disponible'}</p>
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

                </motion.div>
             )}
             </AnimatePresence>
        </div>
    );
};

const AddLeadForm = ({ onOpenChange, onAddLead, stage }: { onOpenChange: (open: boolean) => void, onAddLead: (newLead: Lead) => void, stage: Etapa }) => {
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
        if (!firestore) {
          toast({
            variant: 'destructive',
            title: 'Error',
            description: 'No se ha podido conectar con la base de datos.',
          });
          return;
        }
        
        const newLead: Lead = {
            id: uuidv4(),
            empresa,
            web,
            sector: sector || 'Desconocido',
            zona: zona || 'Otro',
            etapa: stage,
            score: 0,
            enrichmentStatus: 'idle',
        };
  
        const leadsCollection = collection(firestore, 'leads');
        const leadDocRef = doc(leadsCollection, newLead.id);
        
        setDoc(leadDocRef, newLead).then(() => {
            toast({
                variant: 'default',
                title: "Lead añadido",
                description: `${empresa} ha sido añadido. ¡Ahora puedes enriquecerlo con IA!`,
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
                  {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Guardar Lead
              </Button>
          </DialogFooter>
      </form>
    )
}

export default function PipelinePage() {
  const pipelineStages: Etapa[] = ["Nuevo", "Investigando", "Contactado", "Reunión", "Oportunidad", "Descartado", "Archivado"];
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isAddLeadOpen, setIsAddLeadOpen] = useState(false);
  const [stageForNewLead, setStageForNewLead] = useState<Etapa>('Nuevo');

  const firestore = useFirestore();
  const leadsCollection = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'leads');
  }, [firestore]);
  const { data: leads, isLoading, error: leadsError } = useCollection<Lead>(leadsCollection);

  const [localLeads, setLocalLeads] = useState<Lead[]>([]);
  const columnRefs = useRef<(HTMLDivElement | null)[]>([]);
  const { toast } = useToast();

  const [isCallMode, setIsCallMode] = useState(false);
  const [callQueue, setCallQueue] = useState<Lead[]>([]);
  const [currentCallIndex, setCurrentCallIndex] = useState(0);

  useEffect(() => {
    if (leads) {
      setLocalLeads(leads);
    }
  }, [leads]);

  const handleUpdateLead = (updatedLead: Lead) => {
    setLocalLeads(prevLeads => prevLeads.map(l => l.id === updatedLead.id ? updatedLead : l));
    if (selectedLead && selectedLead.id === updatedLead.id) {
        setSelectedLead(updatedLead); // Keep the panel open with updated info
    }
  };

  const handleAddLead = (newLead: Lead) => {
    setLocalLeads(prevLeads => [newLead, ...prevLeads]);
  };

  const handleDragEnd = async (lead: Lead, info: { point: { x: number, y: number } }) => {
    let targetStage: Etapa | null = null;
    const leadCard = document.querySelector(`[data-lead-id="${lead.id}"]`);
    if (leadCard) {
        (leadCard as HTMLElement).style.zIndex = 'auto';
    }


    pipelineStages.forEach((stage, index) => {
        const columnEl = columnRefs.current[index];
        if (columnEl) {
            const rect = columnEl.getBoundingClientRect();
            if (
                info.point.x >= rect.left &&
                info.point.x <= rect.right &&
                info.point.y >= rect.top &&
                info.point.y <= rect.bottom
            ) {
                targetStage = stage;
            }
        }
    });

    if (targetStage && targetStage !== lead.etapa) {
        const originalStage = lead.etapa;
        const updatedLead: Lead = { ...lead, etapa: targetStage };
        
        handleUpdateLead(updatedLead);

        if (firestore) {
            const leadRef = doc(firestore, 'leads', lead.id);
            try {
                await updateDoc(leadRef, { etapa: targetStage });
                toast({
                    title: 'Lead actualizado',
                    description: `${lead.empresa} se ha movido a la etapa "${targetStage}".`,
                });
            } catch (error) {
                toast({
                    variant: 'destructive',
                    title: 'Error al actualizar',
                    description: `No se pudo mover ${lead.empresa}.`,
                });
                handleUpdateLead({ ...lead, etapa: originalStage }); // Revert on error
            }
        }
    }
  };

  const startCallMode = () => {
    if (!leads) return;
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

  if (isCallMode) {
      if (callQueue.length === 0) return null;
      const currentLead = callQueue[currentCallIndex];
      return (
          <div className="w-full h-full">Implement CallMode component here</div>
      )
  }
  
  return (
    <Dialog open={isAddLeadOpen} onOpenChange={setIsAddLeadOpen}>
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
                    pipelineStages.map((etapa, index) => {
                    const stageLeads = (localLeads || []).filter(l => l.etapa === etapa);
                    const config = stageConfig[etapa] || stageConfig['Descartado'];
                    const colors = stageColors[config.color];
                    
                    return (
                        <div key={etapa} className="w-80 flex-shrink-0 flex flex-col" ref={el => columnRefs.current[index] = el}>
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
                                        <motion.div
                                            key={lead.id}
                                            layout
                                            layoutId={lead.id}
                                            drag
                                            dragMomentum={false}
                                            onDragStart={(e, info) => {
                                                const leadCard = (e.target as HTMLElement).closest(`[data-lead-id="${lead.id}"]`);
                                                if (leadCard) {
                                                    (leadCard as HTMLElement).style.zIndex = '100';
                                                }
                                            }}
                                            whileDrag={{ scale: 1.05, rotate: 2, boxShadow: "0px 10px 30px rgba(0,0,0,0.2)" }}
                                            onDragEnd={(event, info) => handleDragEnd(lead, info)}
                                            className="cursor-grab active:cursor-grabbing"
                                            data-lead-id={lead.id}
                                        >
                                            <LeadCard lead={lead} onSelect={setSelectedLead} onUpdateLead={handleUpdateLead} />
                                        </motion.div>
                                    ))
                                ) : (
                                <div className="text-center text-xs text-muted-foreground py-10 px-4">
                                    Arrastra un lead aquí o cambia su etapa para añadirlo.
                                </div>
                                )}
                            </AnimatePresence>
                            <DialogTrigger asChild>
                                <Button variant="ghost" className='w-full text-muted-foreground hover:text-primary mt-2' onClick={() => setStageForNewLead(etapa)}>
                                    <Plus className="w-4 h-4 mr-2"/> Añadir lead
                                </Button>
                            </DialogTrigger>
                        </div>
                        </div>
                    )
                    }))}
                </div>
                </div>
            </div>
            <SheetContent className="w-full sm:max-w-xl md:max-w-2xl p-0 bg-card border-l overflow-hidden">
                <LeadDetailPanel lead={selectedLead} onUpdateLead={handleUpdateLead} onSelect={setSelectedLead} />
            </SheetContent>
        </Sheet>
        <DialogContent className="sm:max-w-[480px]">
            <DialogHeader>
                <DialogTitle>Añadir Lead a "{stageForNewLead}"</DialogTitle>
                <DialogDescription>
                    Introduce la información básica de la empresa. Podrás enriquecerla con IA más tarde.
                </DialogDescription>
            </DialogHeader>
            <AddLeadForm onOpenChange={setIsAddLeadOpen} onAddLead={handleAddLead} stage={stageForNewLead} />
        </DialogContent>
    </Dialog>
  );
}
