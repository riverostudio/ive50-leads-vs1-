
'use client';

import React, {useState, useEffect, useMemo, useRef} from 'react';
import Link from 'next/link';
import {LEADS} from '@/lib/data';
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
  Info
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
} from '@vis.gl/react-google-maps';
import type {Lead} from '@/lib/types';
import {getDistanceMatrix, geocodeAddress} from './actions';
import {useUserLocation} from '@/hooks/use-user-location';
import {useToast} from '@/hooks/use-toast';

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
  value,
  icon: Icon,
  color,
  change,
}: {
  title: string;
  value: number;
  icon: React.ElementType;
  color: string;
  change: string;
}) => {
  const colors: Record<string, string> = {
    verde: 'from-emerald-500 to-green-500',
    azul: 'from-blue-500 to-cyan-400',
    morado: 'from-purple-500 to-indigo-500',
  };

  return (
    <div
      className={cn(
        'relative p-6 rounded-2xl bg-card border border-border shadow-lg shadow-black/5 overflow-hidden',
        color
      )}
    >
      <div className="absolute top-0 right-0 h-24 w-24 bg-white/10 rounded-bl-full"></div>
      <div className="relative z-10">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-4xl font-bold text-foreground">
              <AnimatedCounter to={value} />
            </p>
          </div>
          <div className={cn('p-3 rounded-xl', `bg-${color}/10`)}>
            <Icon className={cn('w-6 h-6', `text-${color}`)} />
          </div>
        </div>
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
  const [address, setAddress] = useState(userLocation?.address || '');
  const [isLoading, setIsLoading] = useState(false);
  const {toast} = useToast();

  const handleSaveLocation = async () => {
    if (!address) {
      toast({
        variant: 'destructive',
        title: 'Dirección vacía',
        description: 'Por favor, introduce una dirección.',
      });
      return;
    }
    setIsLoading(true);
    const result = await geocodeAddress(address);
    if (result.data) {
      setUserLocation({address, coords: result.data});
      toast({
        title: 'Ubicación guardada',
        description: `Tu ubicación de origen se ha establecido en ${address}.`,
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
          value={address}
          onChange={(e) => setAddress(e.target.value)}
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

const RadarMap = () => {
  const [filter, setFilter] = useState('Todas');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [distanceInfo, setDistanceInfo] = useState<DistanceInfo | null>(null);
  const [isLoadingDistance, setIsLoadingDistance] = useState(false);
  const {userLocation} = useUserLocation();
  const map = useMap();

  const position = {lat: 40.416775, lng: -3.70379};
  
  const filteredLeads = useMemo(() => {
    switch (filter) {
      case 'Potenciales':
        return LEADS.filter(lead => lead.score >= 80);
      case 'Nuevas':
        return LEADS.filter(lead => lead.etapa === 'Nuevo');
      case 'Todas':
      default:
        return LEADS;
    }
  }, [filter]);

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
    if (userLocation?.coords) {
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

  const legendItems = [
    { color: 'bg-emerald-500', label: 'Alto Potencial (90+)', score: 90 },
    { color: 'bg-amber-500', label: 'Potencial Medio (80-89)', score: 80 },
    { color: 'bg-zinc-500', label: 'Bajo Potencial (<80)', score: 0 },
  ];

  return (
    <div className="bg-card border border-border rounded-2xl p-6 flex flex-col h-[600px]">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-lg">Radar Madrid</h3>
        <div className="flex items-center gap-1 bg-secondary p-1 rounded-lg">
          {['Todas', 'Potenciales', 'Nuevas'].map((f) => (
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

            {filteredLeads.map((lead) => (
              <AdvancedMarker
                key={lead.id}
                position={lead.coordenadas}
                onClick={() => handleMarkerClick(lead)}
              >
                <span className="relative flex h-4 w-4">
                  {lead.score > 90 && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  )}
                  <span
                    className={cn(
                      'relative inline-flex rounded-full h-4 w-4 border-2 border-background',
                      lead.score > 90
                        ? 'bg-emerald-500'
                        : lead.score > 80
                        ? 'bg-amber-500'
                        : 'bg-zinc-500'
                    )}
                  ></span>
                </span>
              </AdvancedMarker>
            ))}

            {selectedLead && (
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
                       <span className="flex-1"><span className="font-semibold">Encaja:</span> {selectedLead.resumen.por_que_encaja}</span>
                     </li>
                      <li className="flex items-start gap-2">
                       <span className="text-red-500 mt-0.5">!</span>
                       <span className="flex-1"><span className="font-semibold">Riesgo:</span> {selectedLead.resumen.riesgos}</span>
                     </li>
                      <li className="flex items-start gap-2">
                       <Info className="w-3 h-3 text-blue-500 mt-0.5 shrink-0" />
                       <span className="flex-1">
                          <span className="font-semibold">Cliente:</span> {selectedLead.logistica.tipo_cliente} ({selectedLead.logistica.volumen_estimado_tier} env/día)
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
          <h4 className="text-xs font-bold mb-2 px-1">Leyenda de Score</h4>
          <div className="space-y-1.5">
            {legendItems.map(item => (
              <div key={item.label} className="flex items-center gap-2">
                <span className={cn('w-3 h-3 rounded-full', item.color)}></span>
                <span className="text-xs text-muted-foreground">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const RadarMapWrapper = () => (
    <APIProvider apiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY!}>
        <RadarMap />
    </APIProvider>
)

const ScoreExplanationCard = () => (
  <div className="bg-card border rounded-2xl p-6 transition-all duration-300 hover:border-emerald-500/50 hover:shadow-2xl hover:shadow-emerald-500/10">
    <div className="flex items-start gap-4">
      <div className="p-3 bg-emerald-500/10 rounded-lg">
        <Gauge className="w-6 h-6 text-emerald-500" />
      </div>
      <div>
        <h3 className="font-bold text-foreground text-lg">
          Potenciador de Leads: ¿Cómo funciona el Score?
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          El score de 0 a 100 es una probabilidad estimada de que la empresa envíe
          +50 paquetes internacionales al día. La IA lo calcula analizando y
          ponderando cientos de señales digitales:
        </p>
      </div>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 mt-4 pl-14">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-secondary rounded-md">
          <Bot className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h4 className="font-semibold text-foreground">
            Señales de Volumen (≈40%)
          </h4>
          <p className="text-xs text-muted-foreground">
            Un Shopify Plus suma más que un WooCommerce. Ofertas de "Warehouse
            Manager" son un indicador potente.
          </p>
        </div>
      </div>
      <div className="flex items-start gap-3">
        <div className="p-2 bg-secondary rounded-md">
          <Globe className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h4 className="font-semibold text-foreground">
            Señales de Internacionalización (≈30%)
          </h4>
          <p className="text-xs text-muted-foreground">
            Múltiples idiomas, políticas de envío a otros países, presencia en
            ferias internacionales.
          </p>
        </div>
      </div>
      <div className="flex items-start gap-3">
        <div className="p-2 bg-secondary rounded-md">
          <GitBranch className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h4 className="font-semibold text-foreground">Fit con Paquetería (≈20%)</h4>
          <p className="text-xs text-muted-foreground">
            La cosmética o moda encajan mejor que la maquinaria pesada. Un modelo
            D2C tiene más frecuencia.
          </p>
        </div>
      </div>
      <div className="flex items-start gap-3">
        <div className="p-2 bg-secondary rounded-md">
          <TrendingUp className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h4 className="font-semibold text-foreground">Calidad de Datos (≈10%)</h4>
          <p className="text-xs text-muted-foreground">
            Señales más recientes y consistentes tienen más peso para asegurar la
            relevancia.
          </p>
        </div>
      </div>
    </div>
  </div>
);

export default function DashboardPage() {
  const kpis = {
    total: LEADS.length,
    potenciales: LEADS.filter((l) => l.score >= 80).length,
    pendientes: LEADS.filter(
      (l) => l.score >= 80 && (l.etapa === 'Nuevo' || l.etapa === 'Investigando')
    ).length,
  };

  const top5Leads = useMemo(
    () => [...LEADS].sort((a, b) => b.score - a.score).slice(0, 5),
    []
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <KpiCard
          title="Total Empresas"
          value={kpis.total}
          icon={Database}
          color="azul"
          change="+25"
        />
        <KpiCard
          title="Potenciales (≥80)"
          value={kpis.potenciales}
          icon={Target}
          color="verde"
          change="+8"
        />
        <KpiCard
          title="Pendientes de Llamar"
          value={kpis.pendientes}
          icon={Phone}
          color="morado"
          change="-2"
        />
      </div>

       <div className="space-y-4">
          <UserLocationBar />
          <RadarMapWrapper />
       </div>
       
       <div className="bg-card border border-border rounded-2xl p-6 flex flex-col">
          <h3 className="font-semibold text-lg mb-4">Enfoque de Hoy (Top 5)</h3>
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
                            <span>{lead.icpFit.internacional ? 'Sí' : 'No'}</span>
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
        </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link href="/dashboard/search" className="block group">
          <div className="bg-card border rounded-2xl p-6 transition-all duration-300 hover:border-emerald-500/50 hover:shadow-2xl hover:shadow-emerald-500/10">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-emerald-500/10 rounded-lg">
                  <Bot className="w-6 h-6 text-emerald-500" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-lg">
                    Buscador IA
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Encuentra nuevos leads con IA
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </Link>
        <Link href="/dashboard/registros" className="block group">
          <div className="bg-card border rounded-2xl p-6 transition-all duration-300 hover:border-emerald-500/50 hover:shadow-2xl hover:shadow-emerald-500/10">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-emerald-500/10 rounded-lg">
                  <Database className="w-6 h-6 text-emerald-500" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground text-lg">
                    Registros de Empresas
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Analiza y califica tu base de datos
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </Link>
      </div>

      <div className="pt-2">
        <ScoreExplanationCard />
      </div>
    </div>
  );
}

    