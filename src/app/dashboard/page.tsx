
'use client';

import React, {useState, useEffect, useMemo, useRef} from 'react';
import Link from 'next/link';
import {
  MapPin,
  Target,
  Phone,
  ArrowRight,
  Bot,
  Database,
  TrendingUp,
  ChevronRight,
  Zap,
  Gauge,
  Brain,
  GitBranch,
  Globe,
  ShoppingCart,
  Building,
  Package,
  Car,
  Clock,
  Loader2,
  Home,
  User,
  Search,
  Info,
  BarChart,
  ShieldCheck,
  AlertTriangle,
  Calendar,
  NotebookText,
} from 'lucide-react';
import {cn} from '@/lib/utils';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import type {Lead} from '@/lib/types';
import {getDistanceMatrix, geocodeAddress} from './actions';
import {useUserLocation} from '@/hooks/use-user-location';
import {useToast} from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { MarkerClusterer } from "@googlemaps/markerclusterer";
import { isToday, isPast, parseISO } from 'date-fns';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { Badge } from '@/components/ui/badge';

const AnimatedCounter = ({to}: {to: number}) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    const duration = 1500; // Increased duration for a smoother feel

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const newCount = Math.floor(progress * to);

      setCount(newCount);

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        setCount(to); // Ensure it ends on the exact number
      }
    };

    requestAnimationFrame(step);
  }, [to]);

  return <span>{count}</span>;
};

const KpiCard = ({
  title,
  description,
  value,
  icon: Icon,
  color,
  change,
  isLoading
}: {
  title: string;
  description: string;
  value: number;
  icon: React.ElementType;
  color: string;
  change: string;
  isLoading?: boolean;
}) => {
  const colorStyles: Record<string, { text: string; bg: string; }> = {
    verde: { text: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    azul: { text: 'text-blue-500', bg: 'bg-blue-500/10' },
    morado: { text: 'text-purple-500', bg: 'bg-purple-500/10' },
    ambar: { text: 'text-amber-500', bg: 'bg-amber-500/10' },
  };

  const selectedStyle = colorStyles[color] || colorStyles.azul;

  if (isLoading) {
    return (
        <div className="relative p-6 rounded-2xl bg-card border border-border shadow-lg shadow-black/5 overflow-hidden">
            <Skeleton className="h-6 w-2/3 mb-2" />
            <Skeleton className="h-10 w-1/3" />
            <Skeleton className="h-4 w-1/2 mt-3" />
        </div>
    )
  }

  return (
    <div
      className={cn(
        'relative p-6 rounded-2xl bg-card border border-border shadow-lg shadow-black/5 overflow-hidden'
      )}
    >
      <div className="absolute top-0 right-0 h-24 w-24 bg-primary/5 rounded-bl-full"></div>
      <div className="relative z-10">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-4xl font-bold text-foreground">
              <AnimatedCounter to={value} />
            </p>
          </div>
          <div className={cn('p-3 rounded-xl', selectedStyle.bg)}>
            <Icon className={cn('w-6 h-6', selectedStyle.text)} />
          </div>
        </div>
        <p className="text-xs text-muted-foreground/80 mt-1">{description}</p>
        <div className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
          <TrendingUp className="w-4 h-4 text-emerald-500" />
          <span>{change} esta semana</span>
        </div>
      </div>
    </div>
  );
};

type DistanceInfo = {
  distance: string;
  duration: string;
};

const UserLocationBar = () => {
  const {userLocation, setUserLocation} = useUserLocation();
  const [inputValue, setInputValue] = useState(userLocation?.address || '');
  const [isLoading, setIsLoading] = useState(false);
  const {toast} = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const places = useMapsLibrary('places');
  const autocomplete = useRef<google.maps.places.Autocomplete | null>(null);

  useEffect(() => {
    if (!places || !inputRef.current || autocomplete.current) return;

    autocomplete.current = new places.Autocomplete(inputRef.current, {
      fields: ['formatted_address', 'geometry'],
      types: ['address'],
      componentRestrictions: { country: 'es' },
    });

    autocomplete.current.addListener('place_changed', () => {
      const place = autocomplete.current?.getPlace();
      if (place?.formatted_address) {
        setInputValue(place.formatted_address);
      }
    });
  }, [places]);

  const handleSaveLocation = async () => {
    if (!inputValue) {
      toast({
        variant: 'destructive',
        title: 'Dirección vacía',
        description: 'Por favor, introduce una dirección.',
      });
      return;
    }
    setIsLoading(true);
    const result = await geocodeAddress(inputValue);
    if (result.data) {
      setUserLocation({address: inputValue, coords: result.data});
      toast({
        title: 'Ubicación guardada',
        description: `Tu ubicación de origen se ha establecido en ${inputValue}.`,
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Error al geocodificar',
        description:
          result.error || 'No se pudo encontrar la dirección introducida.',
      });
    }
    setIsLoading(false);
  };

  if (userLocation) {
    return (
      <div className="bg-card border rounded-xl p-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
          <Home className="w-5 h-5 text-primary" />
          <div>
            <p className="text-xs text-muted-foreground">Tu ubicación actual</p>
            <p className="font-semibold text-sm">{userLocation.address}</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setUserLocation(null)}>
          Cambiar
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-card border rounded-xl p-3 space-y-2 shadow-sm">
      <label className="text-sm font-semibold flex items-center gap-2">
        <MapPin className="w-5 h-5 text-primary" />
        ¿Dónde estás ubicado?
      </label>
      <div className="flex gap-2">
        <Input
          ref={inputRef}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Ej: Plaza de Castilla, Madrid"
          onKeyDown={(e) => e.key === 'Enter' && handleSaveLocation()}
        />
        <Button onClick={handleSaveLocation} disabled={isLoading}>
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            'Guardar'
          )}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground px-1">
        Tu ubicación se usa para calcular distancias y tiempos de ruta.
      </p>
    </div>
  );
};


const Markers = ({ leads, onMarkerClick }: { leads: Lead[], onMarkerClick: (lead: Lead) => void }) => {
  const map = useMap();
  const [markers, setMarkers] = React.useState<{ [key: string]: google.maps.marker.AdvancedMarkerElement }>({});
  const clusterer = React.useRef<MarkerClusterer | null>(null);

  React.useEffect(() => {
    if (!map) return;
    clusterer.current = new MarkerClusterer({ map });
  }, [map]);

  React.useEffect(() => {
    clusterer.current?.clearMarkers();
    const newMarkers = Object.values(markers);
    if(newMarkers.length > 0) {
      clusterer.current?.addMarkers(newMarkers as any);
    }
  }, [markers]);

  const setMarkerRef = (marker: google.maps.marker.AdvancedMarkerElement | null, key: string) => {
    if (marker && markers[key]) return;
    if (!marker && !markers[key]) return;

    setMarkers((prev) => {
      if (marker) {
        return { ...prev, [key]: marker };
      } else {
        const newMarkers = { ...prev };
        delete newMarkers[key];
        return newMarkers;
      }
    });
  };

  return (
    <>
      {leads.map((lead) => {
        if (!lead.coordenadas) return null;
        const score = lead.score || 0;
        let color = "#71717A"; // zinc-500
        let gColor = "#FFFFFF";

        if (score >= 90) {
          color = "#10B981"; // emerald-500
        } else if (score >= 80) {
          color = "#F59E0B"; // amber-500
        }

        return (
          <AdvancedMarker
            key={lead.id}
            position={lead.coordenadas}
            ref={(marker) => setMarkerRef(marker, lead.id)}
            onClick={() => onMarkerClick(lead)}
            title={lead.empresa}
          >
            <Pin background={color} borderColor={"white"} glyphColor={gColor} />
          </AdvancedMarker>
        );
      })}
    </>
  );
};

const RadarMap = ({leads}: {leads: Lead[]}) => {
  const [filter, setFilter] = useState('Todas');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [distanceInfo, setDistanceInfo] = useState<DistanceInfo | null>(null);
  const [isLoadingDistance, setIsLoadingDistance] = useState(false);
  const {userLocation} = useUserLocation();
  const map = useMap();

  const position = {lat: 40.416775, lng: -3.70379};
  
  const filteredLeads = useMemo(() => {
    if (!leads) return [];
    
    switch (filter) {
      case 'Potenciales':
        return leads.filter(lead => lead.score >= 80);
      case 'Para Hoy':
        return leads.filter(lead => {
          if (!lead.proximaAccion?.fecha) return false;
          const actionDate = parseISO(lead.proximaAccion.fecha);
          const today = new Date();
          today.setHours(0,0,0,0);
          return isToday(actionDate) || isPast(actionDate);
        });
      case 'Todas':
      default:
        return leads;
    }
  }, [filter, leads]);

  const leadsOnMap = useMemo(() => {
    return filteredLeads.filter(lead => lead.coordenadas);
  }, [filteredLeads]);


  if (!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) {
    return (
      <div className="flex items-center justify-center h-full bg-secondary/50 rounded-lg text-muted-foreground">
        Google Maps API Key is missing.
      </div>
    );
  }

  const handleMarkerClick = async (lead: Lead) => {
    setSelectedLead(lead);
    setDistanceInfo(null);
    if (map && lead.coordenadas) {
      map.panTo(lead.coordenadas);
    }
    if (userLocation?.coords && lead.coordenadas) {
      setIsLoadingDistance(true);
      const result = await getDistanceMatrix(userLocation.coords, lead.coordenadas);
      if (result.data) {
        setDistanceInfo(result.data);
      }
      setIsLoadingDistance(false);
    }
  };
  
  const handleCenterMap = () => {
    if (!map) return;
    map.panTo(userLocation?.coords || position);
    map.setZoom(userLocation?.coords ? 12 : 9);
  }

  const allLegends = {
    todas: [
        { color: 'bg-emerald-500', label: 'Alto Potencial (90+)' },
        { color: 'bg-amber-500', label: 'Potencial Medio (80-89)' },
        { color: 'bg-zinc-500', label: 'Bajo Potencial (<80)' },
    ],
    potenciales: [
        { color: 'bg-emerald-500', label: 'Alto Potencial (90+)' },
        { color: 'bg-amber-500', label: 'Potencial Medio (80-89)' },
    ],
    paraHoy: [
        { icon: AlertTriangle, color: 'text-red-500', label: 'Acción Vencida' },
        { icon: Calendar, color: 'text-blue-500', label: 'Acción para Hoy' },
    ]
  };

  const activeLegend = useMemo(() => {
      if (filter === 'Potenciales') return allLegends.potenciales;
      if (filter === 'Para Hoy') return allLegends.paraHoy;
      return allLegends.todas;
  }, [filter]);


  return (
    <div className="bg-card border border-border rounded-2xl p-6 flex flex-col h-[600px]">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
            <h3 className="font-semibold text-lg">Radar Madrid</h3>
            <Badge variant="secondary">{leadsOnMap.length}</Badge>
        </div>
        <div className="flex items-center gap-1 bg-secondary p-1 rounded-lg">
          {['Todas', 'Potenciales', 'Para Hoy'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                'px-3 py-1 text-xs font-medium rounded-md transition-colors',
                filter === f
                  ? 'bg-background shadow-sm text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 relative bg-secondary/50 rounded-lg overflow-hidden">
          <Map
            defaultCenter={position}
            defaultZoom={9}
            mapId="c833b1282a5c9339"
            gestureHandling={'greedy'}
            disableDefaultUI={true}
            zoomControl={true}
            className="w-full h-full rounded-lg"
          >
            {userLocation?.coords && (
              <AdvancedMarker position={userLocation.coords} title={'Tu ubicación'}>
                 <Pin
                    background={'#A855F7'}
                    glyphColor={'#FFFFFF'}
                    borderColor={'#FFFFFF'}
                  >
                    <User className="w-5 h-5" />
                  </Pin>
              </AdvancedMarker>
            )}

            <Markers leads={leadsOnMap} onMarkerClick={handleMarkerClick} />

            {selectedLead && selectedLead.coordenadas && (
              <InfoWindow
                position={selectedLead.coordenadas}
                onCloseClick={() => setSelectedLead(null)}
                minWidth={250}
              >
                <div className="p-2 space-y-2">
                  <div className="flex justify-between items-start gap-2">
                     <h4 className="font-bold text-base text-foreground pr-4">{selectedLead.empresa}</h4>
                     <span className={cn(
                       "font-bold text-lg",
                       selectedLead.score >= 90 ? 'text-emerald-500' : 
                       selectedLead.score >= 80 ? 'text-amber-500' : 'text-zinc-500'
                     )}>
                       {selectedLead.score}
                     </span>
                  </div>

                  <div className="border-t my-2"></div>
                  
                  <ul className="space-y-1.5 text-xs">
                     <li className="flex items-start gap-2">
                       <span className="text-emerald-500 mt-0.5">✔</span>
                       <span className="flex-1"><span className="font-semibold">Encaja:</span> {selectedLead.resumen?.por_que_encaja}</span>
                     </li>
                      <li className="flex items-start gap-2">
                       <span className="text-red-500 mt-0.5">!</span>
                       <span className="flex-1"><span className="font-semibold">Riesgo:</span> {selectedLead.resumen?.riesgos}</span>
                     </li>
                      <li className="flex items-start gap-2">
                       <Info className="w-3 h-3 text-blue-500 mt-0.5 shrink-0" />
                       <span className="flex-1">
                          <span className="font-semibold">Cliente:</span> {selectedLead.logistica?.tipo_cliente?.value} ({selectedLead.logistica?.volumen_estimado_tier?.value} env/día)
                       </span>
                     </li>
                  </ul>

                   <div className="border-t my-2"></div>

                  {!userLocation && <p className='text-xs text-amber-600'>Define tu ubicación para calcular la ruta.</p>}

                  {isLoadingDistance && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Calculando ruta...</span>
                    </div>
                  )}

                  {distanceInfo && (
                    <div className="text-xs space-y-1">
                      <div className="flex items-center gap-2">
                        <Car className="w-4 h-4 text-primary" />
                        <span className="font-semibold">
                          {distanceInfo.distance}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-primary" />
                        <span className="font-semibold">
                          {distanceInfo.duration}
                        </span>
                      </div>
                    </div>
                  )}

                  <Link
                    href={`/dashboard/registros?id=${selectedLead.id}`}
                    className="text-xs text-primary hover:underline mt-2 inline-block font-semibold"
                  >
                    Ver ficha completa <ArrowRight className="inline w-3 h-3"/>
                  </Link>
                </div>
              </InfoWindow>
            )}
          </Map>
        <Button size="icon" variant="secondary" onClick={handleCenterMap} className="absolute top-2 right-2 rounded-full shadow-lg">
            <Target className="w-5 h-5"/>
        </Button>
        <div className="absolute bottom-2 left-2 bg-card/80 backdrop-blur-sm p-2 rounded-lg shadow-lg border border-border">
            <h4 className="text-xs font-bold mb-2 px-1">Leyenda</h4>
            <div className="space-y-1.5">
                {activeLegend.map(item => (
                <div key={item.label} className="flex items-center gap-2">
                    {item.color && item.icon ? (
                       <item.icon className={cn('w-3 h-3', item.color)} />
                    ) : (
                       <span className={cn('w-3 h-3 rounded-full', item.color)}></span>
                    )}
                    <span className="text-xs text-muted-foreground">{item.label}</span>
                </div>
                ))}
            </div>
        </div>
      </div>
    </div>
  );
};

const ScoreExplanationCard = () => (
  <div className="bg-card border rounded-2xl p-6 transition-all duration-300 hover:border-primary/50 hover:shadow-2xl hover:shadow-primary/10">
    <div className="flex items-start gap-4">
      <div className="p-3 bg-primary/10 rounded-lg">
        <Brain className="w-6 h-6 text-primary" />
      </div>
      <div>
        <h3 className="font-bold text-foreground text-lg">
          Score: ¿Cómo funciona la inteligencia?
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          La puntuación es un Índice de Calidad 360° que combina inteligencia digital con datos financieros y de riesgo. Así se distribuye su importancia:
        </p>
      </div>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 mt-4 pl-14">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-secondary rounded-md">
          <BarChart className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h4 className="font-semibold text-foreground">
            Salud Financiera (≈40%)
          </h4>
          <p className="text-xs text-muted-foreground">
            Analizamos el EBITDA, beneficio neto y deuda. Un lead que factura mucho pero pierde dinero es arriesgado.
          </p>
        </div>
      </div>
      <div className="flex items-start gap-3">
        <div className="p-2 bg-secondary rounded-md">
          <ShieldCheck className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h4 className="font-semibold text-foreground">
            Indicadores de Riesgo (≈30%)
          </h4>
          <p className="text-xs text-muted-foreground">
            El rating predictivo y el comportamiento de pagos (Paydex) nos alertan de empresas que no podrán pagar.
          </p>
        </div>
      </div>
      <div className="flex items-start gap-3">
        <div className="p-2 bg-secondary rounded-md">
          <Bot className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h4 className="font-semibold text-foreground">Señales Digitales y Volumen (≈30%)</h4>
          <p className="text-xs text-muted-foreground">
            Tecnologías web, ofertas de empleo logístico y presencia internacional para confirmar el potencial.
          </p>
        </div>
      </div>
      <div className="flex items-start gap-3">
        <div className="p-2 bg-secondary rounded-md">
          <Gauge className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h4 className="font-semibold text-foreground">Calidad de Datos</h4>
          <p className="text-xs text-muted-foreground">
            La IA pondera la consistencia y actualidad de todas las fuentes para asegurar la máxima fiabilidad.
          </p>
        </div>
      </div>
    </div>
    <div className="mt-6 flex justify-end">
        <Link href="/dashboard/tour">
            <Button variant="outline" className="text-primary border-primary/20 hover:bg-primary/10 hover:text-primary">
                Ver el proceso completo de la IA
                <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
        </Link>
    </div>
  </div>
);

export default function DashboardPage() {
  const firestore = useFirestore();
  const leadsCollection = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'leads');
  }, [firestore]);
  const { data: leads, isLoading } = useCollection<Lead>(leadsCollection);

  const kpis = useMemo(() => {
    if (!leads) return { total: 0, potenciales: 0, pendientes: 0, llamadasProgramadas: 0 };
    return {
      total: leads.length,
      potenciales: leads.filter((l) => l.score >= 80).length,
      pendientes: leads.filter(
        (l) => l.score >= 80 && (l.etapa === 'Nuevo' || l.etapa === 'Investigando')
      ).length,
      llamadasProgramadas: leads.filter(l => l.etapa === 'Contactado').length,
    }
  }, [leads]);

  const top5Leads = useMemo(
    () => leads ? [...leads].sort((a, b) => b.score - a.score).slice(0, 5) : [],
    [leads]
  );
  
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KpiCard
          title="Total Empresas"
          description="Todos los leads en BBDD"
          value={kpis.total}
          icon={Database}
          color="azul"
          change="+15"
          isLoading={isLoading}
        />
        <KpiCard
          title="Potenciales (≥80)"
          description="Leads con score ≥ 80"
          value={kpis.potenciales}
          icon={Target}
          color="verde"
          change="+3"
          isLoading={isLoading}
        />
        <KpiCard
          title="Pendientes de Calificar"
          description="Potenciales en etapa 'Nuevo' o 'Investigando'"
          value={kpis.pendientes}
          icon={NotebookText}
          color="morado"
          change="+1"
          isLoading={isLoading}
        />
        <KpiCard
          title="Llamadas Programadas"
          description="Leads en la etapa de 'Contactado'"
          value={kpis.llamadasProgramadas}
          icon={Phone}
          color="ambar"
          change="+5"
          isLoading={isLoading}
        />
      </div>

       <div className="space-y-4">
          {apiKey ? (
            <APIProvider apiKey={apiKey} libraries={['places', 'marker']}>
              <UserLocationBar />
              {isLoading ? (
                <Skeleton className='h-[600px] w-full rounded-2xl'/>
              ) : (
                <RadarMap leads={leads || []} />
              )}
            </APIProvider>
          ) : (
            <>
              <UserLocationBar />
              <div className='h-[600px] bg-card border rounded-2xl flex items-center justify-center text-muted-foreground'>
                Google Maps API Key not configured.
              </div>
            </>
          )}
       </div>
       
       <div className="bg-card border border-border rounded-2xl p-6 flex flex-col">
          <h3 className="font-semibold text-lg mb-4">Enfoque de Hoy (Top 5)</h3>
          {isLoading ? (
             <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {Array.from({length: 5}).map((_, i) => <Skeleton key={i} className='h-40 rounded-xl'/>)}
            </div>
          ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {top5Leads.map((lead) => {
              const scoreColor =
                lead.score >= 90
                  ? 'emerald'
                  : lead.score >= 80
                  ? 'amber'
                  : 'zinc';
              return (
                <Link
                  key={lead.id}
                  href={`/dashboard/registros?id=${lead.id}`}
                  className="block group"
                >
                  <div
                    className={cn(
                      'p-4 h-full flex flex-col justify-between rounded-xl border-l-4 transition-all duration-300',
                      `border-${scoreColor}-500`,
                      `bg-${scoreColor}-500/5 hover:bg-${scoreColor}-500/10`,
                      `hover:shadow-lg hover:shadow-${scoreColor}-500/10`
                    )}
                  >
                    <div>
                      <div className="flex justify-between items-start">
                        <p className="font-bold text-base text-foreground">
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
                      <p className="text-xs text-muted-foreground mt-1 italic">
                        "{lead.decision?.razon}"
                      </p>
                    </div>
                    <div className="mt-3">
                        <div className="flex items-center gap-4 text-xs mt-3 text-muted-foreground">
                        <div className="flex items-center gap-1.5" title="Zona">
                            <MapPin className="w-3 h-3" />
                            <span>{lead.zona}</span>
                        </div>
                        <div
                            className="flex items-center gap-1.5"
                            title="Internacional"
                        >
                            <Globe className="w-3 h-3 text-sky-500" />
                            <span>{lead.icpFit?.internacional?.value === 'true' ? 'Sí' : 'No'}</span>
                        </div>
                        </div>
                        <div className="flex justify-end mt-2">
                        <Button
                            size="sm"
                            variant="ghost"
                            className="h-auto px-2 py-1 text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            Ver Ficha <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                        </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
          )}
        </div>

      <div className="pt-2">
        <ScoreExplanationCard />
      </div>
    </div>
  );
}

    
    