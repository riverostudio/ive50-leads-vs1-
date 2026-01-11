
'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { Lead } from '@/lib/types';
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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { getDistanceMatrix, geocodeAddress } from './actions';
import { useUserLocation } from '@/hooks/use-user-location';
import { StyledCard } from '@/components/ui/styled-card';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { collection, doc } from 'firebase/firestore';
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
import { Label } from '@/components/ui/label';
import { v4 as uuidv4 } from 'uuid';
import { useToast } from '@/hooks/use-toast';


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

const AddLeadForm = ({ onOpenChange }: { onOpenChange: (open: boolean) => void }) => {
  const firestore = useFirestore();
  const leadsCollection = useMemoFirebase(() => collection(firestore, 'leads'), [firestore]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const [empresa, setEmpresa] = useState('');
  const [web, setWeb] = useState('');
  const [sector, setSector] = useState('');
  const [zona, setZona] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empresa || !web || !sector || !zona) {
      toast({
        variant: 'destructive',
        title: 'Campos incompletos',
        description: 'Por favor, rellena todos los campos del formulario.',
      });
      return;
    }
    setIsLoading(true);

    // Geocode address to get coordinates. Let's use zona for a rough geocode
    const geocodeResult = await geocodeAddress(`${zona}, Madrid, Spain`);
    const coordenadas = geocodeResult.data || { lat: 40.416775, lng: -3.703790 }; // Default to Madrid center

    const newLead: Lead = {
      id: uuidv4(),
      empresa,
      web,
      sector,
      zona: zona as Lead['zona'],
      direccion: zona, // Simple for now
      coordenadas,
      score: 0, // Manual leads start at 0
      etapa: 'Investigando',
      señales: ['Entrada Manual'],
      analisisIA: 'Lead añadido manualmente, pendiente de análisis.',
      decision: {
        razon: 'Lead añadido manualmente.',
        confianza: 'Baja',
      },
      resumen: {
        que_hace: 'Pendiente de análisis.',
        por_que_encaja: 'Pendiente de análisis.',
        riesgos: 'Pendiente de análisis.',
      },
      icpFit: {
        madrid_operativo: 'unknown',
        internacional: 'unknown',
        parcel_fit: 'unknown',
        volumen_estimado: 'unknown',
        exclusiones_detectadas: false,
        gigante_obvio: false,
      },
      evidencias: {
        shipping_page: false,
        returns_page: false,
        tracking: false,
        señales_almacen: false,
        partner_3pl: false,
      },
      logistica: {
        volumen_estimado_tier: 'unknown',
        tipo_cliente: 'B2C',
        destino_probable: 'Pendiente de análisis.',
        producto_probable: 'Pendiente de análisis.',
      },
      callPrep: {
        contacto_sugerido: 'Pendiente de análisis.',
        guion: 'Pendiente de análisis.',
      }
    };
    
    // Non-blocking write to Firestore
    addDocumentNonBlocking(leadsCollection, newLead);

    toast({
        title: "Lead añadido",
        description: `${empresa} ha sido añadido a la base de datos.`,
    });
    
    setIsLoading(false);
    onOpenChange(false);
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 py-4">
        <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="empresa" className="text-right">Empresa</Label>
            <Input id="empresa" value={empresa} onChange={(e) => setEmpresa(e.target.value)} className="col-span-3" placeholder="Nombre de la empresa" />
        </div>
        <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="web" className="text-right">Web</Label>
            <Input id="web" value={web} onChange={(e) => setWeb(e.target.value)} className="col-span-3" placeholder="ejemplo.com" />
        </div>
        <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="sector" className="text-right">Sector</Label>
            <Input id="sector" value={sector} onChange={(e) => setSector(e.target.value)} className="col-span-3" placeholder="Ej: Moda, Cosmética..." />
        </div>
        <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="zona" className="text-right">Zona</Label>
            <Input id="zona" value={zona} onChange={(e) => setZona(e.target.value)} className="col-span-3" placeholder="Ej: Fuenlabrada, Centro..." />
        </div>
        <DialogFooter>
            <Button type="submit" disabled={isLoading}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Guardar Empresa
            </Button>
        </DialogFooter>
    </form>
  )
}

const LeadDetail = ({ lead }: { lead: Lead | null }) => {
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
              href={`https://${lead.web}`}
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
          <KpiCard title="Etapa" value={lead.etapa} icon={GitBranch} />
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

  const firestore = useFirestore();
  const leadsQuery = useMemoFirebase(() => collection(firestore, 'leads'), [firestore]);
  const { data: leads, isLoading } = useCollection<Lead>(leadsQuery);

  useEffect(() => {
    const leadId = searchParams.get('id');
    if (leadId) {
      setSelectedLeadId(leadId);
    } else if (leads && leads.length > 0 && !selectedLeadId) {
      setSelectedLeadId(leads[0].id);
    }
  }, [searchParams, leads, selectedLeadId]);

  const filteredLeads = useMemo(() => {
    if (!leads) return [];
    return leads.filter(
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
                <Button variant="outline" size="sm">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Añadir Lead
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Añadir Nuevo Lead Manualmente</DialogTitle>
                    <DialogDescription>
                        Introduce los detalles de la nueva empresa. El sistema intentará enriquecer los datos más tarde.
                    </DialogDescription>
                </DialogHeader>
                <AddLeadForm onOpenChange={setIsFormOpen}/>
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
                  'w-full text-left p-4 border-b border-border transition-colors',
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
            <LeadDetail lead={selectedLead} />
        )}
      </div>
    </div>
  );
}

export default function RegistrosPageWrapper() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <RegistrosPage />
    </Suspense>
  );
}

    