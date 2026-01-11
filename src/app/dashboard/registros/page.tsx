
'use client';

import React, { useState, useEffect, useMemo, Suspense, useTransition } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { Lead, Etapa } from '@/lib/types';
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
  MoreHorizontal
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getDistanceMatrix } from './actions';
import { useUserLocation } from '@/hooks/use-user-location';
import { StyledCard } from '@/components/ui/styled-card';
import { Skeleton } from '@/components/ui/skeleton';
import { LEADS } from '@/lib/data';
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
import { enrichAndSaveLead } from './actions';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ETAPAS } from '@/lib/data';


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

    const handleSelectStage = (etapa: Etapa) => {
        onUpdateLead({ ...lead, etapa });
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
        statusClasses[value.toString()]
      )}
    >
      <span className="font-medium">{label}</span>
      <span className="font-bold text-xs px-2 py-1 rounded-full bg-background/50">
        {statusText[value.toString()]}
      </span>
    </div>
  );
};


const KpiCard = ({
  title,
  value,
  icon: Icon,
}: {
  title: string;
  value: React.ReactNode;
  icon: React.ElementType;
}) => (
  <StyledCard className="p-4">
    <div className="flex items-center gap-3">
      <div className="p-2 bg-primary/10 rounded-lg">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{title}</p>
        <div className="text-base font-bold text-foreground">{value}</div>
      </div>
    </div>
  </StyledCard>
);

const RouteKpiCard = ({ lead }: { lead: Lead }) => {
  const [distanceInfo, setDistanceInfo] = useState<{
    distance: string;
    duration: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { userLocation } = useUserLocation();

  useEffect(() => {
    const calculateRoute = async () => {
      if (!userLocation || !lead) return;

      setIsLoading(true);
      setError(null);
      setDistanceInfo(null);

      const result = await getDistanceMatrix(
        userLocation.coords,
        lead.coordenadas
      );

      if (result.data) {
        setDistanceInfo(result.data);
      } else {
        setError(result.error || 'No se pudo calcular la ruta.');
      }
      setIsLoading(false);
    };

    calculateRoute();
  }, [lead, userLocation]);

  const renderContent = () => {
    if (!userLocation) {
      return (
        <span className="text-xs text-amber-600">
          Define tu ubicación para calcular.
        </span>
      );
    }
    if (isLoading) {
      return (
        <div className="flex items-center gap-2 text-xs">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Calculando...</span>
        </div>
      );
    }
    if (error) {
      return <span className="text-xs text-red-600">{error}</span>;
    }
    if (distanceInfo) {
      return (
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <Car className="w-4 h-4 text-muted-foreground" />
            <span>{distanceInfo.distance}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <span>{distanceInfo.duration}</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return <KpiCard title="Ruta desde tu ubicación" value={renderContent()} icon={MapPin} />;
};


export const EvidenceItem = ({
  title,
  value,
}: {
  title: string;
  value: string | string[] | boolean;
}) => {
  const renderValue = () => {
    if (typeof value === 'boolean') {
      return value ? (
        <span className="font-bold text-emerald-600">Detectado</span>
      ) : (
        <span className="text-muted-foreground">No detectado</span>
      );
    }
    if (Array.isArray(value)) {
      return value.join(', ');
    }
    return value;
  };

  return (
    <div className="flex justify-between items-center text-sm py-2 border-b border-border/50">
      <p className="text-muted-foreground">{title}</p>
      <p className="font-semibold text-foreground text-right">{renderValue()}</p>
    </div>
  );
};

const AddLeadForm = ({ onOpenChange, onAddLead }: { onOpenChange: (open: boolean) => void, onAddLead: (newLead: Lead) => void }) => {
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const [empresa, setEmpresa] = useState('');
  const [web, setWeb] = useState('');
  const [sector, setSector] = useState('');
  const [zona, setZona] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empresa || !web) {
      toast({
        variant: 'destructive',
        title: 'Campos requeridos',
        description: 'El nombre de la empresa y la web son obligatorios.',
      });
      return;
    }
    
    startTransition(async () => {
      toast({
        title: "Analizando empresa...",
        description: `La IA está investigando a ${empresa}. Esto puede tardar un momento.`,
      });

      const result = await enrichAndSaveLead({ empresa, web, sector, zona });

      if (result.error) {
        toast({
            variant: 'destructive',
            title: 'Error en el análisis',
            description: result.error,
        });
      } else if (result.data) {
        toast({
            variant: 'default',
            title: "¡Lead enriquecido y guardado!",
            description: `${empresa} ha sido añadido a tus registros con un score de ${result.data?.score || 0}.`,
        });
        onAddLead(result.data);
        onOpenChange(false);
      }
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

const LeadDetail = ({ lead, onUpdateLead }: { lead: Lead | null, onUpdateLead: (lead: Lead) => void }) => {
  if (!lead) {
    return (
      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
        <div className="text-center">
          <Database className="w-12 h-12 mx-auto mb-2" />
          <p>Selecciona un lead para ver los detalles</p>
        </div>
      </div>
    );
  }

  const scoreColor =
    lead.score >= 90 ? 'emerald' : lead.score >= 80 ? 'amber' : 'zinc';

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-foreground">
              {lead.empresa}
            </h2>
            <a
              href={lead.web.startsWith('http') ? lead.web : `https://${lead.web}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-primary hover:underline flex items-center gap-1"
            >
              {lead.web} <Globe className="w-3 h-3" />
            </a>
          </div>
          <div className="text-center">
            <p
              className={cn(
                'text-4xl font-bold',
                `text-${scoreColor}-500`
              )}
            >
              {lead.score}
            </p>
            <p className="text-xs text-muted-foreground font-semibold">
              HIVE SCORE
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 mt-4 text-sm">
           <StageSelector lead={lead} onUpdateLead={onUpdateLead} />
          <span className="px-2 py-1 bg-secondary rounded-md font-semibold">
            {lead.sector}
          </span>
          <span className="px-2 py-1 bg-secondary rounded-md font-semibold">
            {lead.zona}
          </span>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
           <KpiCard title="Etapa" value={<StageSelector lead={lead} onUpdateLead={onUpdateLead} />} icon={GitBranch} />
          <KpiCard
            title="Tipo Cliente"
            value={lead.logistica.tipo_cliente}
            icon={lead.logistica.tipo_cliente === 'B2B' ? Building : Briefcase}
          />
          <KpiCard
            title="Volumen Estimado"
            value={`${lead.logistica.volumen_estimado_tier} env/día`}
            icon={Package}
          />
          <RouteKpiCard lead={lead} />
        </div>

        {/* AI Analysis */}
        <StyledCard>
          <div className="flex items-start gap-4">
            <div className="p-2 bg-primary/10 rounded-lg mt-1">
              <Bot className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">
                Análisis Ejecutivo IA
              </h3>
              <p className="text-sm text-emerald-600 font-semibold mt-2">
                ¿Por qué encaja?
              </p>
              <p className="text-sm text-muted-foreground">
                {lead.resumen.por_que_encaja}
              </p>
              <p className="text-sm text-red-600 font-semibold mt-2">
                Posibles Riesgos
              </p>
              <p className="text-sm text-muted-foreground">
                {lead.resumen.riesgos}
              </p>
            </div>
          </div>
        </StyledCard>

        {/* ICP & Evidences */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <StyledCard>
            <h3 className="font-semibold text-foreground mb-3">
              ICP Fit (Checklist)
            </h3>
            <div className="space-y-2">
              <IcpChecklistItem
                label="Ubicación Madrid (Operativa)"
                value={lead.icpFit.madrid_operativo}
              />
              <IcpChecklistItem
                label="Actividad Internacional"
                value={lead.icpFit.internacional}
              />
              <IcpChecklistItem
                label="Formato Parcel (<25kg)"
                value={lead.icpFit.parcel_fit}
              />
              <IcpChecklistItem
                label="Volumen >50/día (Estimado)"
                value={lead.icpFit.volumen_estimado}
              />
            </div>
          </StyledCard>
          <StyledCard>
            <h3 className="font-semibold text-foreground mb-3">
              Evidencias Digitales
            </h3>
            <div className="space-y-1">
              <EvidenceItem
                title="E-commerce"
                value={lead.evidencias.stack_ecommerce || 'N/A'}
              />
              <EvidenceItem
                title="Idiomas"
                value={lead.evidencias.idiomas || []}
              />
              <EvidenceItem
                title="Página de Envíos"
                value={lead.evidencias.shipping_page}
              />
              <EvidenceItem
                title="Ofertas de Almacén"
                value={lead.evidencias.señales_almacen}
              />
            </div>
          </StyledCard>
        </div>

         {/* Call Prep */}
        <StyledCard>
           <h3 className="font-semibold text-foreground mb-3">
              Guion de Llamada Rápido
            </h3>
            <div className="p-4 bg-secondary/50 rounded-lg border border-dashed border-primary/30">
                <p className='text-sm text-foreground/90'>{lead.callPrep.guion}</p>
                 <p className="text-xs text-muted-foreground mt-3">Posible contacto: <span className='font-semibold'>{lead.callPrep.contacto_sugerido}</span></p>
            </div>
        </StyledCard>

      </div>
    </div>
  );
};

function RegistrosPage() {
  const searchParams = useSearchParams();
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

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
    toast({
      title: "Etapa actualizada",
      description: `${updatedLead.empresa} se ha movido a ${updatedLead.etapa}.`
    })
  };

  const handleAddLead = (newLead: Lead) => {
    setLeads(prevLeads => [newLead, ...prevLeads]);
    setSelectedLeadId(newLead.id);
  }

  useEffect(() => {
    const leadId = searchParams.get('id');
    if (leadId) {
      setSelectedLeadId(leadId);
    } else if (leads && leads.length > 0 && !selectedLeadId) {
      // Automatically select the first lead if none is selected
      const sortedLeads = [...leads].sort((a, b) => b.score - a.score);
      setSelectedLeadId(sortedLeads[0].id);
    }
  }, [searchParams, leads, selectedLeadId]);

  const filteredLeads = useMemo(() => {
    if (!leads) return [];
    const sorted = [...leads].sort((a, b) => b.score - a.score);
    if (!searchTerm) return sorted;
    return sorted.filter(
      (lead) =>
        lead.empresa.toLowerCase().includes(searchTerm.toLowerCase()) ||
        lead.sector.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm, leads]);

  const selectedLead = useMemo(() => {
    if (!leads) return null;
    return leads.find((lead) => lead.id === selectedLeadId) || null;
  }, [selectedLeadId, leads]);

  return (
    <div className="flex h-[calc(100vh-140px)] animate-in fade-in duration-500">
      {/* Left Panel: List */}
      <div className="w-full max-w-sm border-r border-border flex flex-col">
        <div className="p-4 border-b border-border flex items-center gap-2">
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
              <button
                key={lead.id}
                onClick={() => setSelectedLeadId(lead.id)}
                className={cn(
                  'w-full text-left p-4 border-b border-border transition-colors group relative',
                  isActive
                    ? `bg-${scoreColor}-500/10`
                    : 'hover:bg-secondary/50'
                )}
              >
                <div className="flex justify-between items-start">
                  <p
                    className={cn(
                      'font-bold text-foreground',
                      isActive && `text-${scoreColor}-600`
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
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Panel: Detail */}
      <div className="flex-1">
        {isLoading && !selectedLead ? (
             <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                    <Loader2 className="w-12 h-12 mx-auto mb-2 animate-spin" />
                    <p>Cargando datos...</p>
                </div>
            </div>
        ) : (
            <LeadDetail lead={selectedLead} onUpdateLead={handleUpdateLead} />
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

    