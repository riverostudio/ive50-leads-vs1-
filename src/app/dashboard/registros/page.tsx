
'use client';

import React, { useState, useEffect, useMemo, Suspense, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import type { Lead, Etapa, ZonaMadrid, Fuente, ScoreBreakdownFactor, Metric, CnaeAnalysisOutput } from '@/lib/types';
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
  ChevronLeft,
  Anchor,
  BoxSelect,
  ShieldOff,
  Activity,
  PhoneForwarded,
  Scale,
  Plus,
  Minus,
  Link as LinkIcon,
  FileBadge,
  BadgeEuro,
  Coins,
  Wallet,
  Landmark,
  PiggyBank,
  Banknote,
  Receipt,
  FileClock,
  CircleDollarSign,
  ShieldAlert,
  ShieldCheck as ShieldCheckIcon,
  Archive,
  Trash2,
  RefreshCw,
  BrainCircuit,
} from 'lucide-react';
import { cn, translateGoogleApiTypes } from '@/lib/utils';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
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
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ETAPAS, ZONAS } from '@/lib/types';
import { motion } from 'framer-motion';
import { Textarea } from '@/components/ui/textarea';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useFirestore, useCollection, useMemoFirebase, deleteDocumentNonBlocking } from '@/firebase';
import { doc, setDoc, collection, updateDoc } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Slider } from '@/components/ui/slider';
import { useIsMobile } from '@/hooks/use-mobile';
import { runLeadEnrichment } from './actions';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { APIProvider, AdvancedMarker, Map, Pin } from '@vis.gl/react-google-maps';
import { useTaskManager } from '@/hooks/use-task-manager';


const stageConfig: Record<Etapa, { title: string; color: string }> = {
  "Nuevo": { title: "Nuevos Leads", color: "cyan" },
  "Investigando": { title: "Calificando", color: "purple" },
  "Contactado": { title: "Llamar Hoy", color: "amber" },
  "Reunión": { title: "Seguimiento", color: "blue" },
  "Oportunidad": { title: "Oportunidad", color: "emerald" },
  "Descartado": { title: "Descartado", color: "zinc" },
  "Archivado": { title: "Archivado", color: "slate" },
};

const stageColors: Record<string, { bg: string; text: string; border: string }> = {
  cyan: { bg: "bg-cyan-500/10", text: "text-cyan-600", border: "border-cyan-500" },
  purple: { bg: "bg-purple-500/10", text: "text-purple-600", border: "border-purple-500" },
  amber: { bg: "bg-amber-500/10", text: "text-amber-600", border: "border-amber-500" },
  blue: { bg: "bg-blue-500/10", text: "text-blue-600", border: "border-blue-500" },
  emerald: { bg: "bg-emerald-500/10", text: "text-emerald-600", border: "border-emerald-500" },
  zinc: { bg: "bg-zinc-500/10", text: "text-zinc-600", border: "border-zinc-500" },
  slate: { bg: "bg-slate-500/10", text: "text-slate-600", border: "border-slate-500" },
};

const StageSelector = ({ lead, onUpdateLead, children, onDelete }: { lead: Lead, onUpdateLead: (lead: Lead) => void, children?: React.ReactNode, onDelete?: () => void }) => {
    const config = stageConfig[lead.etapa] || stageConfig['Descartado'];
    const colors = stageColors[config.color];
    const firestore = useFirestore();

    const handleSelectStage = (etapa: Etapa) => {
        const updatedLead = { ...lead, etapa };
        onUpdateLead(updatedLead);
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
                <DropdownMenuLabel>Cambiar Etapa</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {ETAPAS.map((etapa) => (
                    <DropdownMenuItem key={etapa} onClick={() => handleSelectStage(etapa)}>
                        {etapa}
                        {lead.etapa === etapa && <Check className="w-4 h-4 ml-auto" />}
                    </DropdownMenuItem>
                ))}
                {onDelete && (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                            className="text-red-500 focus:bg-red-500/10 focus:text-red-600"
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete();
                            }}
                        >
                            <Trash2 className="mr-2 h-4 w-4" />
                            <span>Eliminar Lead</span>
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
};


export const IcpChecklistItem = ({
  label,
  value,
  tooltip
}: {
  label: string;
  value: 'true' | 'false' | 'unknown' | boolean | undefined;
  tooltip?: string;
}) => {
  const safeValue = value === true ? 'true' : value === false ? 'false' : (value || 'unknown');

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

  const itemContent = (
    <div
      className={cn(
        'flex items-center justify-between p-2 rounded-lg text-sm',
        statusClasses[safeValue as keyof typeof statusClasses]
      )}
    >
      <span className="font-medium">{label}</span>
      <span className="font-bold text-xs px-2 py-1 rounded-full bg-background/50">
        {statusText[safeValue as keyof typeof statusText]}
      </span>
    </div>
  );

  if (tooltip) {
    return (
      <Tooltip>
        <TooltipTrigger className="w-full text-left">{itemContent}</TooltipTrigger>
        <TooltipContent className="max-w-xs">
          <p>{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return itemContent;
};


const AnimatedCounter = ({ to, isCurrency = false, className }: { to: number; isCurrency?: boolean; className?: string }) => {
    const [count, setCount] = useState(0);
  
    useEffect(() => {
      if (to === null || to === undefined) return;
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
  
    if (to === null || to === undefined) return null;

    const formatNumber = (num: number) => {
        if (isCurrency) {
            return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(num);
        }
        return new Intl.NumberFormat('es-ES').format(parseFloat(num.toFixed(0)));
    }

    return <span className={className}>{formatNumber(count)}</span>;
};


const AddLeadForm = ({ onOpenChange, onAddLead }: { onOpenChange: (open: boolean) => void, onAddLead: (newLead: Lead) => void }) => {
  const [isPending, startTransition] = React.useTransition();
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
          etapa: 'Nuevo',
          score: 0, // Starts with 0 score, needs enrichment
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

const InfoCard = ({ icon: Icon, title, children, className }: { icon: React.ElementType, title: string, children: React.ReactNode, className?: string }) => (
    <div className={cn("relative bg-card/80 border border-border rounded-xl p-4 shadow-sm", className)}>
        <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
            <Icon className="w-5 h-5 text-primary" /> {title}
        </h3>
        {children}
    </div>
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

const EvidencePopover = ({ evidenceIds, sources }: { evidenceIds?: string[]; sources: Fuente[] }) => {
  if (!evidenceIds || evidenceIds.length === 0) return null;

  const relevantSources = sources.filter(s => evidenceIds.includes(s.id));

  if (relevantSources.length === 0) return null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="ml-1.5 h-5 w-5 text-muted-foreground hover:text-primary transition-colors">
          <LinkIcon className="w-3 h-3" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 text-sm">
        <div className="grid gap-4">
          <div className="space-y-1">
            <h4 className="font-medium leading-none">Fuentes de Evidencia</h4>
            <p className="text-xs text-muted-foreground">
              Datos que respaldan esta métrica.
            </p>
          </div>
          <div className="grid gap-3">
            {relevantSources.map(source => (
              <div key={source.id} className="p-2 border rounded-md bg-secondary/50">
                <p className="font-semibold text-xs truncate text-primary">{source.nombre}</p>
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground hover:underline truncate block">
                  {source.url}
                </a>
                {source.extract && (
                  <p className="text-xs mt-1 italic border-l-2 pl-2">"{source.extract}"</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};


const DataPoint = ({ label, value, icon: Icon, tooltip, metric, sources }: { label: string; value?: string | React.ReactNode; icon?: React.ElementType; tooltip?: string, metric?: Metric<any>, sources?: Fuente[] }) => {
    
  let displayValue: React.ReactNode = value;
  
  if (metric?.value !== undefined && metric.value !== null) {
     if (typeof metric.value === 'boolean') {
        displayValue = metric.value ? 'Sí' : 'No';
     } else if (metric.value === 'true' || metric.value === 'false' || metric.value === 'unknown') {
         const map = { 'true': 'Sí', 'false': 'No', 'unknown': '?' };
         displayValue = map[metric.value as keyof typeof map];
     } else if (Array.isArray(metric.value)) {
        displayValue = metric.value.join(', ');
     }
      else {
        displayValue = String(metric.value);
      }
  }

  if (displayValue === undefined || displayValue === null || displayValue === '') {
      displayValue = <span className="text-muted-foreground/70">N/A</span>;
  }

  const content = (
    <div className="flex items-start gap-3 text-sm py-1.5 border-b border-border/50">
      {Icon && <Icon className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />}
      <div className="flex-1 flex justify-between items-center">
        <div className="text-muted-foreground flex items-center gap-1">{label}</div>
        <div className="flex items-center gap-1">
          <span className="font-semibold text-foreground text-right">{displayValue}</span>
          {metric && sources && <EvidencePopover evidenceIds={metric.evidenceIds || []} sources={sources} />}
        </div>
      </div>
    </div>
  );
  
  if (tooltip) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <div className="w-full text-left cursor-help">{content}</div>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs"><p>{tooltip}</p></TooltipContent>
        </Tooltip>
    );
  }

  return content;
};


const MetricItem = ({ label, value, metric, isCurrency = false, tooltip, sources, icon: Icon }: { label: string, value?: number | string | undefined | null, metric?: Metric<number>, isCurrency?: boolean, tooltip?: string, sources?: Fuente[], icon?: React.ElementType }) => {
    const displayValue = metric?.value;

    const content = (
        <div className="flex justify-between items-center text-sm py-1.5 border-b border-border/50">
            <div className="text-muted-foreground flex items-center gap-2">
                {Icon && <Icon className="w-4 h-4" />}
                {label}
            </div>
            <div className="font-semibold text-foreground text-right flex items-center gap-1">
                {typeof displayValue === 'number' ? <AnimatedCounter to={displayValue} isCurrency={isCurrency} /> : (displayValue || <span className="text-muted-foreground/70">N/A</span>)}
                {metric && sources && <EvidencePopover evidenceIds={metric.evidenceIds || []} sources={sources} />}
            </div>
        </div>
    );
    
    if (tooltip) {
        return (
            <Tooltip>
                <TooltipTrigger asChild>
                    <div className="w-full text-left cursor-help">{content}</div>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs"><p>{tooltip}</p></TooltipContent>
            </Tooltip>
        );
    }
    return content;
};

const RiskMetricItem = ({ label, value, metric, children, tooltip, sources, icon: Icon }: { label: string, value?: React.ReactNode, metric?: Metric<any>, children?: React.ReactNode, tooltip?: string, sources?: Fuente[], icon?: React.ElementType }) => {
    let displayValue: React.ReactNode = children || value;
    if (metric?.value !== undefined && metric.value !== null) {
        if (typeof metric.value === 'boolean') {
            displayValue = metric.value ? <XCircle className="text-red-500"/> : <CheckCircle className="text-emerald-500"/>;
        } else if (typeof metric.value === 'object' && 'existe' in metric.value) {
            const exists = (metric.value as { existe: boolean }).existe;
            displayValue = exists ? <XCircle className="text-red-500"/> : <CheckCircle className="text-emerald-500"/>;
        }
        else {
           displayValue = String(metric.value);
        }
    } else {
        displayValue = children || value || <span className="text-muted-foreground/70">N/A</span>;
    }
    
    const content = (
      <div className="flex justify-between items-center text-sm py-1.5 border-b border-border/50">
        <div className="text-muted-foreground flex items-center gap-2">
            {Icon && <Icon className="w-4 h-4" />}
            {label}
        </div>
        <div className="font-semibold text-foreground text-right flex items-center gap-1">
          {displayValue}
          {metric && sources && <EvidencePopover evidenceIds={metric.evidenceIds || []} sources={sources} />}
        </div>
      </div>
    );

    if (tooltip) {
        return (
            <Tooltip>
                <TooltipTrigger asChild>
                    <div className="w-full text-left cursor-help">{content}</div>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs"><p>{tooltip}</p></TooltipContent>
            </Tooltip>
        );
    }
    return content;
};

const ScoreBreakdownItem = ({ factor, sources }: { factor: ScoreBreakdownFactor, sources: Fuente[] }) => {
  const isPositive = factor.impact > 0;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="w-full cursor-help">
          <div className="flex justify-between items-center text-sm py-1.5 border-b border-border/50">
            <div className="text-muted-foreground text-left flex items-center gap-1">
              {factor.label}
              {factor.evidenceIds && factor.evidenceIds.length > 0 && <EvidencePopover evidenceIds={factor.evidenceIds} sources={sources} />}
            </div>
            <div className={cn("font-semibold flex items-center gap-1", isPositive ? "text-emerald-500" : "text-red-500")}>
              {isPositive ? <Plus className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
              {Math.abs(factor.impact)}
            </div>
          </div>
        </div>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">
        <p className="font-semibold mb-1">{factor.label}</p>
        <p className="text-xs">{factor.tooltip}</p>
      </TooltipContent>
    </Tooltip>
  );
};

const AiFinanceExplanationCard = () => (
    <InfoCard icon={BrainCircuit} title="Entendiendo la Estimación de la IA">
        <p className="text-sm text-muted-foreground mb-4">
            Las siguientes métricas financieras y de riesgo no son datos reales, sino una **estimación informada** generada por la IA para evaluar el potencial del lead. Así es como funciona el proceso:
        </p>
        <div className="space-y-3 text-xs">
            <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-1 size-4 rounded-full bg-primary/20 flex items-center justify-center font-bold text-primary">1</div>
                <div>
                    <h4 className="font-semibold text-foreground">Creación de 'Huella Digital'</h4>
                    <p className="text-muted-foreground">La IA analiza todo el contenido de la web, el sector, el tamaño aparente y otras señales para crear un perfil único de la empresa.</p>
                </div>
            </div>
            <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-1 size-4 rounded-full bg-primary/20 flex items-center justify-center font-bold text-primary">2</div>
                <div>
                    <h4 className="font-semibold text-foreground">Comparación con el Mercado</h4>
                    <p className="text-muted-foreground">Compara esta "huella" con patrones de miles de empresas similares para encontrar un punto de referencia.</p>
                </div>
            </div>
            <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-1 size-4 rounded-full bg-primary/20 flex items-center justify-center font-bold text-primary">3</div>
                <div>
                    <h4 className="font-semibold text-foreground">Estimación Educada</h4>
                    <p className="text-muted-foreground">El resultado es una estimación probabilística. Su principal valor no es la exactitud, sino la **capacidad de comparar un lead con otro** y priorizar esfuerzos.</p>
                </div>
            </div>
        </div>
    </InfoCard>
);

const LeadDetail = ({ lead, onUpdateLead, onClose, onDeleteLead }: { lead: Lead | null, onUpdateLead: (lead: Lead) => void, onClose?: () => void, onDeleteLead: (lead: Lead) => void }) => {
    const [newNote, setNewNote] = useState('');
    const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
    const [detailedError, setDetailedError] = useState<string | null>(null);
    const { toast } = useToast();
    const firestore = useFirestore();
    const isMobile = useIsMobile();
    const { runTask, tasks } = useTaskManager();

    const isEnrichingNow = useMemo(() => 
        tasks.some(t => t.leadId === lead?.id && t.name.startsWith('Investigación') && t.status === 'running'),
        [tasks, lead]
    );

    const leadToDisplay = useMemo(() => {
        if (!lead) return null;
        const runningTask = tasks.find(t => t.leadId === lead.id && t.name.startsWith('Investigación') && t.status === 'running');
        if (runningTask) {
            return { ...lead, enrichmentStatus: 'running', enrichmentProgress: lead.enrichmentProgress, enrichmentStep: lead.enrichmentStep, enrichmentLog: lead.enrichmentLog };
        }
        return lead;
    }, [lead, tasks]);

    const handleResetEnrichment = async () => {
        if (!firestore || !leadToDisplay) return;

        setIsResetDialogOpen(false);

        try {
            const leadRef = doc(firestore, 'leads', leadToDisplay.id);
            await updateDoc(leadRef, {
                enrichmentStatus: 'idle',
                enrichmentProgress: 0,
                enrichmentStep: null,
                enrichmentLog: [],
            });
            
            toast({
                title: 'Investigación Reiniciada',
                description: `Ahora puedes iniciar un nuevo análisis para ${leadToDisplay.empresa}.`,
            });
        } catch (error) {
            toast({
                variant: "destructive",
                title: "Error al reiniciar",
                description: "No se pudo reiniciar el estado del lead.",
            });
        }
    };
    
    if (!leadToDisplay) {
        return (
        <div className="w-full h-full hidden md:flex items-center justify-center text-muted-foreground bg-secondary/20">
            <div className="text-center">
            <Database className="w-12 h-12 mx-auto mb-2" />
            <p>Selecciona un lead para ver los detalles</p>
            </div>
        </div>
        );
    }
    
    const needsEnrichment = !leadToDisplay.enrichmentStatus || leadToDisplay.enrichmentStatus === 'idle';
    const enrichmentPanelVisible = leadToDisplay.enrichmentStatus && leadToDisplay.enrichmentStatus !== 'idle';
    const scoreColor = leadToDisplay.score >= 90 ? 'emerald' : leadToDisplay.score >= 80 ? 'amber' : 'zinc';

    const handleEnrich = async () => {
        if (!firestore || !leadToDisplay) return;

        if (!leadToDisplay.web) {
            toast({
                variant: "destructive",
                title: "Falta la Web",
                description: "Es necesario añadir una página web al lead para poder enriquecerlo.",
            });
            return;
        }

        toast({
            title: 'Iniciando Investigación...',
            description: 'La IA está analizando el lead. Este proceso puede tardar unos minutos.',
        });

        runTask(
            `Investigación: ${leadToDisplay.empresa}`,
            { leadId: leadToDisplay.id },
            runLeadEnrichment(leadToDisplay.id)
        );
    };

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
            ...(leadToDisplay.historial || []),
            {
                fecha: new Date().toISOString(),
                usuario: 'Álvaro', // Assuming current user
                nota: newNote,
            }
        ];
        
        const updatedLead = { ...leadToDisplay, historial: updatedHistory };
        onUpdateLead(updatedLead);
        
        if (firestore) {
            const leadRef = doc(firestore, 'leads', leadToDisplay.id);
            updateDoc(leadRef, { historial: updatedHistory });
        }

        setNewNote('');
        toast({
            title: 'Nota guardada',
            description: `Se ha añadido una nueva nota al historial de ${leadToDisplay.empresa}.`,
        });
    };
    
    const { 
        metricasFinancieras: fin, 
        metricasRiesgo: risk,
        evidencias: evid,
        logistica: logist,
        exclusiones: exclus,
        contactabilidad: contact,
        estadoOperativo: op,
        fuentes,
        callPrep,
        scoreBreakdown,
        resumen,
        icpFit,
        cnaeAnalysis,
    } = leadToDisplay;
    const sources = fuentes || [];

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
            
            <h2 className="text-xl md:text-2xl font-bold text-foreground">
              {leadToDisplay.empresa}
            </h2>
            <a
              href={leadToDisplay.web && !leadToDisplay.web.startsWith('http') ? `https://${leadToDisplay.web}`: leadToDisplay.web || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-primary hover:underline flex items-center gap-1"
            >
              {leadToDisplay.web} <Globe className="w-3 h-3" />
            </a>
          </div>
          <div className="text-center ml-4">
             <Tooltip>
                <TooltipTrigger>
                    <p
                    className={cn(
                        'text-3xl md:text-4xl font-bold cursor-pointer',
                        leadToDisplay.enrichmentStatus === 'done' ? `text-${scoreColor}-500` : 'text-muted-foreground'
                    )}
                    >
                    {leadToDisplay.score}
                    </p>
                </TooltipTrigger>
                <TooltipContent>
                    <p className="font-semibold">{leadToDisplay.enrichmentStatus === 'done' ? 'Score Definitivo' : 'Score Preliminar'}</p>
                </TooltipContent>
            </Tooltip>

            <p className="text-xs text-muted-foreground font-semibold">
              SCORE
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between flex-wrap gap-2 mt-4 text-sm">
           <div className='flex items-center gap-2'>
                <StageSelector lead={leadToDisplay} onUpdateLead={onUpdateLead} onDelete={() => onDeleteLead(leadToDisplay)} />
                <span className="px-2 py-1 bg-secondary rounded-md font-semibold text-xs md:text-sm">
                    {translateGoogleApiTypes(leadToDisplay.sector)}
                </span>
                <span className="px-2 py-1 bg-secondary rounded-md font-semibold text-xs md:text-sm">
                    {leadToDisplay.zona}
                </span>
           </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        
        <Tabs defaultValue="overview" className="w-full">
            <div className="sticky top-0 z-20 bg-background/90 backdrop-blur-sm border-b border-t px-4 md:px-6">
                <TabsList className="grid w-full max-w-5xl mx-auto grid-cols-4 md:grid-cols-7 h-auto p-1">
                    <TabsTrigger value="overview"><FileText className="w-4 h-4 mr-2" /> Visión General</TabsTrigger>
                    <TabsTrigger value="ubicacion"><MapPin className="w-4 h-4 mr-2" /> Ubicación</TabsTrigger>
                    <TabsTrigger value="profile"><Bot className="w-4 h-4 mr-2" /> Análisis de Perfil</TabsTrigger>
                    <TabsTrigger value="cnae"><BarChart className="w-4 h-4 mr-2" /> CNAE</TabsTrigger>
                    <TabsTrigger value="finance"><Shield className="w-4 h-4 mr-2" /> Financiero y Riesgo</TabsTrigger>
                    <TabsTrigger value="contact"><Handshake className="w-4 h-4 mr-2" /> Contacto</TabsTrigger>
                    <TabsTrigger value="sources"><FileBadge className="w-4 h-4 mr-2" /> Fuentes</TabsTrigger>
                </TabsList>
            </div>
            
            <div className="p-4 md:p-6 max-w-4xl mx-auto w-full">
                {enrichmentPanelVisible && (
                    <InfoCard 
                        icon={Bot} 
                        title={
                            leadToDisplay.enrichmentStatus === 'done' ? "Investigación Completada" :
                            leadToDisplay.enrichmentStatus === 'error' ? "Investigación con Errores" :
                            "Estado de la Investigación"
                        }
                        className='mb-6'
                    >
                        <div className='flex items-center gap-4 mb-2'>
                            <Progress value={leadToDisplay.enrichmentProgress || 0} className={cn('h-2', leadToDisplay.enrichmentStatus === 'done' && '[&>div]:bg-emerald-500', leadToDisplay.enrichmentStatus === 'error' && '[&>div]:bg-amber-500')} />
                            <span className='font-bold text-lg text-primary'>{leadToDisplay.enrichmentProgress || 0}%</span>
                        </div>
                        <p className='text-sm font-semibold mb-2'>{leadToDisplay.enrichmentStep || 'Iniciando...'}</p>
                        <div className='space-y-2 max-h-40 overflow-y-auto custom-scrollbar p-2 bg-secondary/50 rounded-md border'>
                        {(leadToDisplay.enrichmentLog || []).map((log, index) => (
                            <div 
                                key={index}
                                className={cn(
                                    'flex items-center gap-2 text-xs',
                                    log.error && 'cursor-pointer hover:bg-destructive/10 p-1 -m-1 rounded-md transition-colors'
                                )}
                                onClick={() => log.error && setDetailedError(log.summary)}
                            >
                                {log.error ? <XCircle className='w-4 h-4 text-red-500 shrink-0' /> : <CheckCircle className='w-4 h-4 text-emerald-500 shrink-0' />}
                                <span className='font-semibold'>{log.step}:</span>
                                <span className={cn('text-muted-foreground truncate', log.error && 'text-red-500/80')}>
                                    {log.error ? 'Fallo - Clic para ver detalles' : log.summary}
                                </span>
                            </div>
                        ))}
                        </div>
                        {(leadToDisplay.enrichmentStatus === 'running' && !isEnrichingNow) && (
                            <div className='mt-4 text-center'>
                                <Button onClick={() => setIsResetDialogOpen(true)} variant="outline" size="sm">
                                    <RefreshCw className="w-4 h-4 mr-2" />
                                    Forzar Reinicio
                                </Button>
                                <p className='text-xs text-muted-foreground mt-2'>La investigación parece atascada. Haz clic para reiniciar.</p>
                            </div>
                        )}
                        {leadToDisplay.enrichmentStatus === 'error' && (
                            <Button onClick={handleEnrich} disabled={isEnrichingNow} className='w-full mt-4'>
                                {isEnrichingNow ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                                Reintentar Investigación
                            </Button>
                        )}
                    </InfoCard>
                )}

                {needsEnrichment && (
                    <div className="p-4 bg-card rounded-lg border border-dashed border-primary mb-6">
                        <h3 className="font-semibold text-lg text-foreground">Ficha Preliminar</h3>
                        <p className="text-sm mt-1 text-muted-foreground">Este es un lead prospectado. Haz clic en "Investigación Completa" para obtener el análisis profundo y el score definitivo.</p>
                        {leadToDisplay.decision?.razon && (
                            <div className='mt-3 text-sm italic border-l-2 pl-2'>"{leadToDisplay.decision.razon}"</div>
                        )}
                        <Button onClick={handleEnrich} disabled={isEnrichingNow} className="mt-4 w-full">
                        {isEnrichingNow ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                        {isEnrichingNow ? 'Investigando...' : 'Investigación Completa'}
                        </Button>
                    </div>
                )}
                <TabsContent value="overview" className="mt-0 space-y-6">
                    <InfoCard icon={FileText} title="Resumen Ejecutivo">
                        <p className="text-sm text-muted-foreground">{resumen?.que_hace || 'Análisis pendiente...'}</p>
                        <ul className="space-y-2 text-sm mt-3">
                            <li className='flex items-start gap-2'><CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" /><span className='font-semibold'>Encaja:</span> {resumen?.por_que_encaja || 'Análisis pendiente.'}</li>
                            <li className='flex items-start gap-2'><AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" /><span className='font-semibold'>Riesgos:</span> {resumen?.riesgos || 'Análisis pendiente.'}</li>
                        </ul>
                    </InfoCard>

                    <InfoCard icon={GitBranch} title="Desglose del Score">
                        {(scoreBreakdown && scoreBreakdown.length > 0) ? (
                            scoreBreakdown.map(factor => (
                            <ScoreBreakdownItem key={factor.label} factor={factor} sources={sources} />
                            ))
                        ) : (
                            <p className="text-sm text-muted-foreground italic text-center py-4">
                            No disponible hasta la investigación completa.
                            </p>
                        )}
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
                            
                            {(leadToDisplay.historial && leadToDisplay.historial.length > 0) ? (
                                <div className="space-y-3 max-h-60 overflow-y-auto custom-scrollbar pr-2">
                                    {leadToDisplay.historial.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()).map((item, index) => (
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
                </TabsContent>
                
                 <TabsContent value="ubicacion" className="mt-0">
                    <InfoCard icon={MapPin} title="Geolocalización del Lead">
                        {leadToDisplay.coordenadas && process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ? (
                            <div className="h-80 w-full rounded-lg overflow-hidden border">
                                <APIProvider apiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}>
                                    <Map
                                        defaultCenter={leadToDisplay.coordenadas}
                                        defaultZoom={15}
                                        mapId="lead_detail_map"
                                        gestureHandling={'greedy'}
                                        disableDefaultUI={true}
                                        zoomControl
                                    >
                                        <AdvancedMarker position={leadToDisplay.coordenadas} title={leadToDisplay.empresa}>
                                            <Pin background={'#10B981'} glyphColor={'#FFFFFF'} borderColor={'#FFFFFF'}>
                                                <Building className="w-5 h-5"/>
                                            </Pin>
                                        </AdvancedMarker>
                                    </Map>
                                </APIProvider>
                            </div>
                        ) : (
                            <div className="h-80 flex flex-col items-center justify-center text-center text-muted-foreground bg-secondary/50 rounded-lg">
                                <MapPin className="w-8 h-8 mb-2" />
                                <p className="font-semibold">Ubicación no disponible</p>
                                {!leadToDisplay.direccion ? (
                                    <p className="text-sm mt-1">Este lead no tiene una dirección postal registrada.</p>
                                ) : (
                                    <p className="text-sm mt-1">Ejecuta la 'Investigación Profunda' para geocodificar la dirección.</p>
                                )}
                            </div>
                        )}
                    </InfoCard>
                </TabsContent>

                <TabsContent value="profile" className="mt-0 space-y-6">
                    <InfoCard icon={Target} title="ICP Fit (Checklist)">
                        <div className="space-y-1.5">
                            <IcpChecklistItem label="Operativa en Madrid" value={icpFit?.madrid_operativo?.value} tooltip="Mide si hay sede/almacén/centro expedición en la zona seleccionada."/>
                            <IcpChecklistItem label="Actividad Internacional" value={icpFit?.internacional?.value} tooltip="Mide señales de envíos fuera de España (export/import)." />
                            <IcpChecklistItem label="Formato Parcel" value={icpFit?.parcel_fit?.value} tooltip="Mide la compatibilidad general con paquetería parcel (no freight)." />
                            <IcpChecklistItem label="Exclusiones Detectadas" value={icpFit?.exclusiones_detectadas} tooltip="Revisa la sección de exclusiones para más detalle." />
                        </div>
                    </InfoCard>
                    <InfoCard icon={MousePointerClick} title="Evidencias Digitales">
                        <div className="space-y-1">
                            <DataPoint icon={Code} label="Stack E-commerce" metric={evid?.stack_ecommerce} sources={sources} tooltip="Mide la plataforma/tecnología (señal de ecom)." />
                            <DataPoint icon={Languages} label="Idiomas Web" metric={evid?.idiomas} sources={sources} tooltip="Mide el nivel de internacionalización." />
                            <DataPoint icon={Globe} label="Página de Envíos" metric={evid?.shipping_page} sources={sources} tooltip="Mide si hay información de shipping." />
                            <DataPoint icon={Package} label="Página de Devoluciones" metric={evid?.returns_page} sources={sources} tooltip="Mide si gestionan returns (típico alto volumen)." />
                            <DataPoint icon={Truck} label="Ofrece Tracking" metric={evid?.tracking} sources={sources} tooltip="Mide si ofrecen seguimiento (madurez logística)." />
                            <DataPoint icon={Warehouse} label="Ofertas Empleo Logístico" metric={evid?.señales_almacen} sources={sources} tooltip="Mide ofertas de logística/warehouse (proxy de actividad)." />
                            <DataPoint icon={Handshake} label="Partner 3PL Detectado" metric={evid?.partner_3pl} sources={sources} tooltip="Mide si usan fulfillment/operador logístico." />
                        </div>
                    </InfoCard>
                    <InfoCard icon={GitBranch} title="Análisis Logístico">
                        <div className="space-y-1">
                            <DataPoint icon={TrendingUp} label="Tier de Volumen" metric={logist?.volumen_estimado_tier} sources={sources} tooltip="Mide el rango de paquetes/día." />
                            <DataPoint icon={Users} label="Tipo de Cliente" metric={logist?.tipo_cliente} sources={sources} tooltip="Mide el modelo operativo (B2B/B2C/Mixto)." />
                            <DataPoint icon={MapPin} label="Destino Probable" metric={logist?.destino_probable} sources={sources} tooltip="Mide los países/zonas objetivo (inferido)." />
                            <DataPoint icon={Package} label="Producto Probable" metric={logist?.producto_probable} sources={sources} tooltip="Mide el tipo de mercancía (inferido)." />
                            <DataPoint icon={AlertTriangle} label="Red Flags Logísticas" metric={logist?.red_flags} sources={sources} tooltip="Mide alertas que bajan la calidad del lead." />
                            <DataPoint icon={Anchor} label="Flujo Internacional" metric={logist?.flujo_internacional} sources={sources} tooltip="Mide el tipo de flujo (export/import/both)." />
                            <DataPoint icon={Car} label="Carriers Detectados" metric={logist?.carriers_detectados} sources={sources} tooltip="Mide qué transportistas aparecen en web/políticas/checkout." />
                        </div>
                    </InfoCard>
                    <InfoCard icon={ShieldOff} title="Exclusiones y Carga">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
                            <IcpChecklistItem label="Mercancía Peligrosa (DGR)" value={exclus?.dgr_mercancia_peligrosa?.value} tooltip="Excluir si se detectan señales de mercancía peligrosa." />
                            <IcpChecklistItem label="Cadena de Frío" value={exclus?.cadena_frio?.value} tooltip="Excluir si requiere temperatura controlada." />
                            <IcpChecklistItem label="Alimentación Fresca" value={exclus?.alimentacion_fresca?.value} tooltip="Excluir si es producto fresco." />
                            <IcpChecklistItem label="Carga Industrial Pesada" value={exclus?.carga_industrial_pesada?.value} tooltip="Normalmente no es paquetería." />
                            <IcpChecklistItem label="Paletización Sistemática" value={exclus?.paletizacion_sistematica?.value} tooltip="Excluir si operan con palets como norma." />
                            <IcpChecklistItem label="Señales Freight (LTL/FTL)" value={exclus?.señales_freight?.value} tooltip="Excluir si es carga/FTL/LTL." />
                        </div>
                    </InfoCard>
                    <InfoCard icon={Activity} title="Estado Operativo">
                        <DataPoint icon={Activity} label="Estado" metric={op?.status} sources={sources} tooltip="Estado real de la empresa cruzando múltiples señales."/>
                        <DataPoint icon={Globe} label="Web Activa" metric={op?.website_alive} sources={sources} tooltip="La web responde y muestra actividad reciente."/>
                        <DataPoint icon={Sparkles} label="Señales Recientes" metric={op?.señales_recientes} sources={sources} tooltip="Noticias, posts o actualizaciones recientes."/>
                        <DataPoint icon={Briefcase} label="Contratación Reciente" metric={op?.hiring_signals_recientes} sources={sources} tooltip="Ofertas de empleo recientes."/>
                        <DataPoint icon={AlertTriangle} label="Conflictos de Datos" metric={op?.conflict_flags} sources={sources} tooltip="Contradicciones entre la base de datos y la web." />
                    </InfoCard>
                </TabsContent>

                <TabsContent value="cnae" className="mt-0">
                    <InfoCard icon={BarChart} title="Análisis Sectorial (CNAE)">
                        {cnaeAnalysis ? (
                            <div className='space-y-3'>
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
                        ) : (
                            <div className="text-center text-muted-foreground py-8">
                                <p className="font-semibold">Análisis no realizado</p>
                                <p className="text-sm mt-1">Este análisis se puede ejecutar desde la página de prospección antes de guardar un lead.</p>
                            </div>
                        )}
                    </InfoCard>
                </TabsContent>
                
                <TabsContent value="finance" className="mt-0 space-y-6">
                    <AiFinanceExplanationCard />
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
                        <InfoCard icon={BarChart} title="Salud Financiera">
                            <Badge variant="outline" className="absolute top-4 right-4 text-amber-600 border-amber-500/50 bg-amber-500/10">Estimación IA</Badge>
                            <MetricItem icon={CircleDollarSign} label="Facturación Anual" metric={fin?.facturacionAnual} sources={sources} isCurrency tooltip="Ingresos totales de la empresa en un año. Mide el tamaño y la capacidad de gasto."/>
                            <MetricItem icon={PiggyBank} label="Beneficio Neto" metric={fin?.resultadoEjercicio} sources={sources} isCurrency tooltip="El beneficio real después de todos los gastos e impuestos. Mide la rentabilidad."/>
                            <MetricItem icon={Banknote} label="EBITDA" metric={fin?.ebitda} sources={sources} isCurrency tooltip="Beneficio antes de intereses, impuestos, depreciación y amortización. Mide la rentabilidad operativa."/>
                            <MetricItem icon={Landmark} label="Activo Total" metric={fin?.activoTotal} sources={sources} isCurrency tooltip="Valor de todos los bienes y derechos que posee la empresa."/>
                            <MetricItem icon={Wallet} label="Patrimonio Neto" metric={fin?.patrimonioNeto} sources={sources} isCurrency tooltip="Capital propio de la empresa (Activos - Pasivos). Mide la solidez financiera."/>
                            <MetricItem icon={Coins} label="Deuda Financiera" metric={fin?.deudaFinanciera} sources={sources} isCurrency tooltip="Total de la deuda con bancos y entidades financieras. Mide el nivel de apalancamiento."/>
                            <MetricItem icon={Receipt} label="Fondo de Maniobra" metric={fin?.fondoManiobra} sources={sources} isCurrency tooltip="Capital disponible a corto plazo para operar (Activo Corriente - Pasivo Corriente). Mide la liquidez."/>
                            <RiskMetricItem icon={TrendingUp} label="Crec. Ventas" tooltip="Crecimiento de la facturación respecto al año anterior.">
                                <TrendIndicator value={fin?.crecimientoVentas?.value} />
                            </RiskMetricItem>
                            <RiskMetricItem icon={TrendingUp} label="Crec. Beneficios" tooltip="Crecimiento del beneficio neto respecto al año anterior.">
                                <TrendIndicator value={fin?.crecimientoBeneficios?.value} />
                            </RiskMetricItem>
                        </InfoCard>
                        <InfoCard icon={Shield} title="Indicadores de Riesgo">
                            <Badge variant="outline" className="absolute top-4 right-4 text-amber-600 border-amber-500/50 bg-amber-500/10">Estimación IA</Badge>
                            <RatingCircle score={risk?.ratingPredictivo?.value} />
                            <RiskMetricItem icon={ShieldCheckIcon} label="Índice Paydex" metric={risk?.paydex} sources={sources} tooltip="Índice de 0 a 100 que mide el comportamiento de pago de una empresa. Más alto es mejor." />
                            <RiskMetricItem icon={BadgeEuro} label="Límite Crédito Rec." metric={risk?.limiteCreditoRecomendado} sources={sources} tooltip="Cantidad máxima recomendada para darle crédito a la empresa sin asumir un riesgo excesivo.">
                                <span className="font-bold text-emerald-500"><AnimatedCounter to={risk?.limiteCreditoRecomendado?.value || 0} isCurrency/></span>
                            </RiskMetricItem>
                            <RiskMetricItem icon={FileClock} label="Retraso Pago (Paydex)" metric={risk?.paydex} sources={sources} tooltip="Índice de 0 a 100 que mide el comportamiento de pago de una empresa. Más alto es mejor." />
                            <RiskMetricItem icon={ShieldAlert} label="Impagos Registrados" metric={risk?.impagosRegistrados} sources={sources} tooltip="Indica si existen deudas impagadas registradas oficialmente en ficheros de morosidad." />
                            <RiskMetricItem icon={FileBadge} label="Reclamaciones Adm." metric={risk?.reclamacionesAdministrativas} sources={sources} tooltip="Indica si la empresa tiene reclamaciones de pago por parte de organismos públicos." />
                        </InfoCard>
                    </div>
                </TabsContent>
                
                <TabsContent value="contact" className="mt-0 space-y-6">
                    <InfoCard icon={Handshake} title="Inteligencia de Contacto">
                        <div className="p-3 bg-secondary/50 rounded-lg border space-y-3 text-sm">
                            <div>
                                <p className="text-muted-foreground flex items-center gap-1"><User className="w-4 h-4"/> Posible Contacto Objetivo:</p>
                                <p className="font-semibold text-foreground text-base">{callPrep?.contacto_sugerido || 'Análisis pendiente...'}</p>
                            </div>

                            {callPrep?.emails && callPrep.emails.length > 0 && (
                                <div className="mt-2">
                                    <p className="text-muted-foreground flex items-center gap-1"><Mail className="w-4 h-4"/> Emails Encontrados:</p>
                                    <div className="flex flex-col gap-1 mt-1">
                                        {callPrep.emails.map((email, i) => (
                                            <div key={i} className="flex items-center justify-between p-2 rounded-md bg-background">
                                                <a href={`mailto:${email.value}`} className="text-sm font-mono text-foreground hover:text-primary transition-colors">{email.value}</a>
                                                <Badge variant="outline" className="text-xs">{email.source}</Badge>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {callPrep?.telefonos && callPrep.telefonos.length > 0 && (
                                <div className="mt-2">
                                    <p className="text-muted-foreground flex items-center gap-1"><Phone className="w-4 h-4"/> Teléfonos Encontrados:</p>
                                    <div className="flex flex-col gap-1 mt-1">
                                        {callPrep.telefonos.map((telefono, i) => (
                                            <div key={i} className="flex items-center justify-between p-2 rounded-md bg-background">
                                                <a href={`tel:${telefono.value}`} className="text-sm font-mono text-foreground hover:text-primary transition-colors">{telefono.value}</a>
                                                <Badge variant="outline" className="text-xs">{telefono.source}</Badge>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {callPrep?.linkedinDirectivos && callPrep.linkedinDirectivos.length > 0 ? (
                                <div className="mt-2">
                                    <p className="text-muted-foreground flex items-center gap-1"><Linkedin className="w-4 h-4"/> Perfiles de Directivos:</p>
                                    <div className="flex flex-wrap gap-2 mt-1">
                                        {callPrep.linkedinDirectivos.map((url, i) => (
                                            <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="text-xs px-2 py-1 rounded bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 font-semibold">Perfil {i+1}</a>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                (leadToDisplay.enrichmentStatus === 'done') && <div>
                                    <p className="text-muted-foreground flex items-center gap-1"><Linkedin className="w-4 h-4"/> Perfiles de Directivos:</p>
                                    <p className="text-sm text-muted-foreground italic">No se encontraron perfiles relevantes.</p>
                                </div>
                            )}
                            <div className="p-3 bg-background rounded-lg border border-dashed border-primary/50 mt-2">
                                <h5 className='font-semibold text-primary mb-1'>Guion de Llamada Rápido</h5>
                                <p className='text-sm text-foreground/90'>{callPrep?.guion || 'Análisis pendiente...'}</p>
                            </div>
                        </div>
                    </InfoCard>
                    <InfoCard icon={PhoneForwarded} title="Contactabilidad">
                        <DataPoint icon={Activity} label="Nivel de Preparación" metric={contact?.call_readiness} sources={sources} tooltip="Puntuación que mide si el lead está listo para ser contactado, basada en la disponibilidad de información." />
                        <DataPoint icon={Phone} label="Teléfono Público" metric={contact?.canales?.telefono_publico} sources={sources} tooltip="Indica si se ha encontrado un teléfono de contacto público." />
                        <DataPoint icon={Mail} label="Email Público" metric={contact?.canales?.email_publico} sources={sources} tooltip="Indica si se ha encontrado un email de contacto público." />
                        <DataPoint icon={NotebookText} label="Formulario de Contacto" metric={contact?.canales?.formulario_contacto} sources={sources} tooltip="Indica si la web tiene un formulario de contacto." />
                        <DataPoint icon={Linkedin} label="LinkedIn" metric={contact?.canales?.linkedin} sources={sources} tooltip="Indica si la empresa tiene perfil en LinkedIn."/>
                    </InfoCard>
                </TabsContent>

                <TabsContent value="sources" className="mt-0">
                    <InfoCard icon={FileBadge} title="Fuentes Usadas en este Análisis">
                        {(sources && sources.length > 0) ? (
                            <div className="space-y-2 max-h-[60vh] overflow-y-auto custom-scrollbar pr-2">
                            {sources.map((source, index) => (
                                <div key={`${source.id}-${index}`} className="text-sm p-3 border rounded-md bg-secondary/30">
                                <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline truncate block">{source.nombre}</a>
                                <p className="text-xs text-muted-foreground truncate">{source.url}</p>
                                {source.extract && (
                                    <p className="text-xs mt-1 italic border-l-2 pl-2">"{source.extract}"</p>
                                )}
                                </div>
                            ))}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground italic text-center py-4">
                            No se han registrado fuentes para este lead.
                            </p>
                        )}
                    </InfoCard>
                </TabsContent>
            </div>
        </Tabs>
      </div>
      <AlertDialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
          <AlertDialogContent>
              <AlertDialogHeader>
                  <AlertDialogTitle>¿Forzar Reinicio de Investigación?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta acción cancelará cualquier proceso de investigación que pueda estar atascado y reseteará el estado del lead. Podrás iniciar un nuevo análisis inmediatamente.
                  </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleResetEnrichment} className={cn(buttonVariants({ variant: "destructive" }))}>
                      Sí, forzar reinicio
                  </AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={!!detailedError} onOpenChange={(open) => !open && setDetailedError(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Detalle del Error Técnico</AlertDialogTitle>
                <AlertDialogDescription>
                    Este es el error completo devuelto por el sistema durante la investigación. Puede ser útil para depuración.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="mt-4 max-h-60 overflow-y-auto rounded-md bg-secondary p-4">
                <pre className="text-sm font-mono whitespace-pre-wrap">{detailedError}</pre>
            </div>
            <AlertDialogFooter>
                <AlertDialogAction onClick={() => setDetailedError(null)}>Cerrar</AlertDialogAction>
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
  
  const activeFilterCount =
    (filters.scoreRange[0] !== 0 || filters.scoreRange[1] !== 100 ? 1 : 0) +
    (filters.stages.length > 0 ? 1 : 0);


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
          <div className="grid grid-cols-1 gap-6">
            
            {/* Filtro Rango Score */}
            <div className='space-y-2'>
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
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);

  
  const firestore = useFirestore();
  const leadsCollection = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'leads');
  }, [firestore]);
  const { data: leads, isLoading } = useCollection<Lead>(leadsCollection);

  const [localLeads, setLocalLeads] = useState<Lead[]>([]);
  
  const isMobile = useIsMobile();
  const { toast } = useToast();
  const initialSelectionDone = useRef(false);

  const defaultFilters = {
    scoreRange: [0, 100],
    stages: [] as Etapa[],
  };
  const [filters, setFilters] = useState(defaultFilters);


  useEffect(() => {
    if (leads) {
      setLocalLeads(leads);
    }
  }, [leads]);

  const handleUpdateLead = (updatedLead: Lead) => {
    setLocalLeads(prevLeads => prevLeads.map(l => l.id === updatedLead.id ? updatedLead : l));
    if (selectedLeadId === updatedLead.id) {
        setSelectedLeadId(updatedLead.id); // Forces re-render of detail view
    }
  };

  const handleAddLead = (newLead: Lead) => {
    setLocalLeads(prevLeads => [newLead, ...prevLeads]);
    setSelectedLeadId(newLead.id);
  }

  const handleDeleteLead = () => {
    if (!leadToDelete || !firestore) return;

    const leadRef = doc(firestore, 'leads', leadToDelete.id);
    deleteDocumentNonBlocking(leadRef);

    toast({
        title: 'Lead eliminado',
        description: `${leadToDelete.empresa} ha sido eliminado de tus registros.`,
    });

    if (selectedLeadId === leadToDelete.id) {
        setSelectedLeadId(null);
    }
    setLeadToDelete(null);
  };

  useEffect(() => {
    const leadIdFromUrl = searchParams.get('id');

    // Priority 1: Select lead from URL if it's not already selected.
    if (leadIdFromUrl) {
      if (selectedLeadId !== leadIdFromUrl) {
        setSelectedLeadId(leadIdFromUrl);
      }
      initialSelectionDone.current = true;
      return;
    }

    // Priority 2: Auto-select the first lead only on the initial load for desktop.
    if (!initialSelectionDone.current && localLeads && localLeads.length > 0 && !isMobile) {
      const sortedLeads = [...localLeads].sort((a, b) => b.score - a.score);
      if (sortedLeads.length > 0) {
        setSelectedLeadId(sortedLeads[0].id);
      }
      initialSelectionDone.current = true; // Mark that auto-selection has been done.
    }
  }, [searchParams, localLeads, isMobile, selectedLeadId]);


  const filteredLeads = useMemo(() => {
    if (!localLeads) return [];
    
    return localLeads
      .filter(lead => {
        // Text search
        if (searchTerm && !(
          lead.empresa.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (lead.sector && lead.sector.toLowerCase().includes(searchTerm.toLowerCase()))
        )) return false;

        // Score range
        if (lead.score < filters.scoreRange[0] || lead.score > filters.scoreRange[1]) return false;

        // Stages
        if (filters.stages.length > 0 && !filters.stages.includes(lead.etapa)) return false;
        
        return true;
      })
      .sort((a, b) => b.score - a.score);
      
  }, [searchTerm, localLeads, filters]);

  const selectedLead = useMemo(() => {
    if (!localLeads) return null;
    return localLeads.find((lead) => lead.id === selectedLeadId) || null;
  }, [selectedLeadId, localLeads]);

  const handleSelectLead = (leadId: string) => {
    setSelectedLeadId(leadId);
  }

  return (
    <TooltipProvider>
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
                        <DialogTitle>Añadir Lead Manualmente</DialogTitle>
                        <DialogDescription>
                            Introduce la información básica de la empresa. Podrás enriquecerla con IA más tarde.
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
              const isEnriched = lead.enrichmentStatus === 'done';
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
                         isEnriched || lead.score > 0 ? `text-${scoreColor}-500` : 'text-muted-foreground'
                      )}
                    >
                      {lead.score}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{translateGoogleApiTypes(lead.sector)}</p>
                   {(!lead.enrichmentStatus || lead.enrichmentStatus === 'idle') && <Badge variant="outline" className='mt-1 text-xs border-amber-500/50 text-amber-600 bg-amber-500/10'>Sin Enriquecer</Badge>}
                   {lead.enrichmentStatus === 'running' && <Badge variant="outline" className='mt-1 text-xs border-blue-500/50 text-blue-600 bg-blue-500/10'>Investigando...</Badge>}
                   {lead.enrichmentStatus === 'error' && <Badge variant="destructive" className='mt-1 text-xs'>Error</Badge>}
                  <div className='absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity' onClick={(e) => e.stopPropagation()}>
                    <StageSelector lead={lead} onUpdateLead={handleUpdateLead} onDelete={() => setLeadToDelete(lead)}>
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
                  onDeleteLead={setLeadToDelete}
              />
          )}
        </div>
      </div>
      <AlertDialog open={!!leadToDelete} onOpenChange={(open) => !open && setLeadToDelete(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>¿Estás absolutamente seguro?</AlertDialogTitle>
                <AlertDialogDescription>
                    Esta acción no se puede deshacer. Esto eliminará permanentemente el lead de
                    "{leadToDelete?.empresa}" de nuestros servidores.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteLead} className={cn(buttonVariants({ variant: "destructive" }))}>
                    Eliminar Definitivamente
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  );
}

export default function RegistrosPageWrapper() {
  return (
    <Suspense fallback={<div className='flex items-center justify-center h-full'><Loader2 className='w-8 h-8 animate-spin' /></div>}>
      <RegistrosPage />
    </Suspense>
  );
}
