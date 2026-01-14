'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  CheckCircle2, 
  ExternalLink, 
  ShieldCheck, 
  Globe, 
  ArrowLeft, 
  Save, 
  ChevronDown, 
  ChevronUp, 
  TrendingUp, 
  BrainCircuit, 
  Trophy, 
  Medal, 
  DollarSign, 
  Activity, 
  Users, 
  Signal, 
  Mail, 
  Linkedin, 
  Phone, 
  UserCheck, 
  Sparkles, 
  Copy, 
  Search, 
  MessageCircle,
  Zap,
  Calculator,
  BarChart3,
  Target,
  AlertTriangle,
  ThumbsUp,
  ThumbsDown,
  Send,
  X,
  Link as LinkIcon,
  HelpCircle,
  PieChart,
  ArrowRight,
  Database,
  History,
  Filter,
  Layers,
  Lightbulb,
  Radio,
  Gauge,
  Info,
  FileText,
  Newspaper,
  Share2,
  MapPin,
  Navigation,
  Truck,
  Car,
  Clock,
  Ban
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { APIProvider, Map, AdvancedMarker, Pin } from '@vis.gl/react-google-maps';


// --- TIPOS DE DATOS ---

type SourceType = "web" | "social" | "legal" | "news";

type Source = { 
  url: string; 
  title?: string; 
  toolUsed: string; 
  retrievedAt: string;
  type: SourceType;
  relevance: "Alta" | "Media";
};

type EvidenceItem = { field: string; claim: string; confidence: number; sources: Source[]; };
type RadarData = { crecimiento: number; tecnologia: number; ubicacion: number; marca: number; logistica: number; };

type DAFO = {
  debilidades: string[];
  amenazas: string[];
  fortalezas: string[];
  oportunidades: string[];
};

type ScoreBreakdown = {
  scalability: number;     
  logistics_pain: number;  
  digital_solvency: number;
  closing_ease: number;    
};

type BuyingSignal = {
  signal: string;
  impact: "Alto" | "Medio" | "Bajo";
  detected_at: string;
};

type SalesPsychology = {
  tone: string;         
  focus: string;        
  suggested_pitch: string;
};

type Coordenadas = { lat: number; lng: number };

type Lead = {
  id: string;
  rank: 1 | 2;
  empresa: string;
  web: string;
  resumen_ia: string;
  score: number;
  score_breakdown: ScoreBreakdown; 
  buying_signals: BuyingSignal[];  
  sales_psychology: SalesPsychology; 
  financials: { revenue_range: string; credit_risk: "Bajo" | "Medio" | "Alto"; trend: "growth" | "stable" | "decline"; growth_yoy: string; };
  location_data: { 
    address_zone: string; 
    distance_to_hub: string; 
    is_industrial_polygon: boolean;
    coordenadas: Coordenadas;
  };
  social_stats: { linkedin_followers: string; traffic_monthly: string; };
  metrics: { empleados: string; tecnologia: string; };
  radar: RadarData;
  contact_info: { 
    name: string; 
    role: string; 
    email?: string; 
    email_source?: string; 
    phone?: string; 
    phone_source?: string; 
    match_reason: string; 
    avatar_initials: string; 
    linkedin_url?: string; 
    linkedin_source?: string; 
  };
  dafo: DAFO; 
  fuentes: Source[];
  evidencia: EvidenceItem[];
};

// --- DATOS MOCK ---

const TOP_LEADS: Lead[] = [
  {
    id: "1",
    rank: 1,
    empresa: "EcoCosmetics Bio S.L.",
    web: "https://ecocosmetics-example.com",
    score: 94,
    score_breakdown: {
      scalability: 95,
      logistics_pain: 88,
      digital_solvency: 92,
      closing_ease: 85
    },
    buying_signals: [
      { signal: "Oferta de empleo activa: 'Responsable de Logística'", impact: "Alto", detected_at: "Hace 2 días" },
      { signal: "Mención en prensa: Expansión a Francia", impact: "Alto", detected_at: "Hace 1 semana" }
    ],
    sales_psychology: {
      tone: "Empático y Visionario",
      focus: "Sostenibilidad y Calidad de Servicio",
      suggested_pitch: "No vendas precio. Vende que tu logística reduce su huella de carbono y cuida sus productos frágiles."
    },
    resumen_ia: "Dominancia clara en el sector bio. Ubicación estratégica en San Fernando y stack Shopify Plus. Crecimiento del 22% anual.",
    financials: { revenue_range: "5M€ - 10M€", credit_risk: "Bajo", trend: "growth", growth_yoy: "+22%" },
    location_data: { address_zone: "Polígono Ind. San Fernando", distance_to_hub: "5.2 km", is_industrial_polygon: true, coordenadas: { lat: 40.485, lng: -3.515 } },
    social_stats: { linkedin_followers: "12.5k", traffic_monthly: "45k visitas" },
    metrics: { empleados: "145", tecnologia: "Shopify Plus" },
    radar: { crecimiento: 90, tecnologia: 100, ubicacion: 95, marca: 85, logistica: 90 },
    contact_info: { 
      name: "Marta López", 
      role: "COO & Logística", 
      email: "marta@ecocosmetics.example", 
      email_source: "Página 'Contacto' Web Oficial",
      phone: "+34 912 345 678", 
      phone_source: "Ficha Google Maps Verificada",
      match_reason: "Decisor clave identificado", 
      avatar_initials: "ML",
      linkedin_url: "https://linkedin.com/in/marta-fake",
      linkedin_source: "Búsqueda directa en Sales Navigator"
    },
    dafo: {
      fortalezas: ["Tecnología puntera (Shopify)", "Ubicación logística ideal"],
      oportunidades: ["Expansión a mercado francés inminente", "Buscan reducir huella de carbono"],
      debilidades: ["Dependencia de un solo carrier actual"],
      amenazas: ["Nuevas regulaciones de bio-plásticos en UE"]
    },
    fuentes: [
      { url: "https://ecocosmetics-example.com/about", title: "Web Corporativa - Quiénes Somos", toolUsed: "Web Scraper", retrievedAt: "24/10/2023", type: "web", relevance: "Alta" },
      { url: "https://einforma.com/eco...", title: "Registro Mercantil - Balance 2022", toolUsed: "API Financiera", retrievedAt: "24/10/2023", type: "legal", relevance: "Alta" },
      { url: "https://linkedin.com/company/eco...", title: "LinkedIn Insights - Crecimiento Empleados", toolUsed: "Social Scanner", retrievedAt: "25/10/2023", type: "social", relevance: "Media" },
      { url: "https://ecommerce-news.es/eco...", title: "Noticia: EcoCosmetics abre mercado en Francia", toolUsed: "News API", retrievedAt: "20/10/2023", type: "news", relevance: "Alta" },
      { url: "https://instagram.com/eco...", title: "Instagram - Engagement", toolUsed: "Social Scanner", retrievedAt: "25/10/2023", type: "social", relevance: "Media" }
    ],
    evidencia: [{ field: "Tech", claim: "Shopify Plus activo", confidence: 1, sources: [] }]
  },
  {
    id: "2",
    rank: 2,
    empresa: "Urban Style Madrid",
    web: "https://urban-style-demo.com",
    score: 78,
    score_breakdown: {
      scalability: 65,
      logistics_pain: 95, 
      digital_solvency: 80,
      closing_ease: 90
    },
    buying_signals: [
      { signal: "Quejas de usuarios en IG por retrasos de envío", impact: "Alto", detected_at: "Últimas 24h" },
      { signal: "Web caída brevemente en Black Friday", impact: "Medio", detected_at: "Histórico reciente" }
    ],
    sales_psychology: {
      tone: "Directo y Solucionador",
      focus: "Rapidez y Resolución de Problemas",
      suggested_pitch: "Entra directo al dolor: 'He visto que tenéis problemas con los tiempos de entrega en Madrid, podemos arreglarlo hoy'."
    },
    resumen_ia: "Opción sólida pero con retos logísticos en última milla. Marca fuerte en redes sociales.",
    financials: { revenue_range: "1M€ - 3M€", credit_risk: "Medio", trend: "stable", growth_yoy: "+5%" },
    location_data: { address_zone: "Barrio Salamanca", distance_to_hub: "18.5 km", is_industrial_polygon: false, coordenadas: { lat: 40.428, lng: -3.688 } },
    social_stats: { linkedin_followers: "3.2k", traffic_monthly: "12k visitas" },
    metrics: { empleados: "25", tecnologia: "WooCommerce" },
    radar: { crecimiento: 60, tecnologia: 70, ubicacion: 40, marca: 95, logistica: 50 },
    contact_info: { 
      name: "Javier García", 
      role: "CEO", 
      email: "javier@urban.example", 
      email_source: "Registro Whois de Dominio",
      phone: "+34 600 000 000",
      phone_source: "Pie de página Web Corporativa",
      match_reason: "Fundador accesible", 
      avatar_initials: "JG",
      linkedin_url: "https://linkedin.com/in/javier-fake",
      linkedin_source: "Perfil vinculado en web"
    },
    dafo: {
      fortalezas: ["Marca muy potente en Instagram", "Base de clientes leal"],
      oportunidades: ["Mejorar tiempos de entrega en Madrid Centro"],
      debilidades: ["Logística ineficiente desde tienda física"],
      amenazas: ["Subida de precios de alquiler en zona prime"]
    },
    fuentes: [
       { url: "https://urban-style.com", title: "Web Principal", toolUsed: "Web Scraper", retrievedAt: "24/10/2023", type: "web", relevance: "Alta" },
       { url: "https://instagram.com/urban...", title: "Comentarios Clientes (Quejas)", toolUsed: "Sentiment Analysis", retrievedAt: "25/10/2023", type: "social", relevance: "Alta" }
    ],
    evidencia: [{ field: "Ubicación", claim: "Acceso difícil camiones", confidence: 0.85, sources: [] }]
  }
];

// --- SISTEMA DE AYUDA CONTEXTUAL ---

const ContextHelp = ({ title, description, advice }: { title: string, description: string, advice: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wrapperRef]);

  return (
    <div className="relative inline-block ml-1" ref={wrapperRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="text-muted-foreground/70 hover:text-primary transition-colors cursor-help p-0.5"
      >
        <HelpCircle className="w-3 h-3" />
      </button>

      {isOpen && (
        <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 bg-foreground text-background p-3 rounded-lg shadow-xl text-xs animate-in fade-in zoom-in-95 duration-200">
           <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-foreground"></div>
           <h5 className="font-bold text-primary mb-1 flex items-center gap-1">
             <Info className="w-3 h-3" /> {title}
           </h5>
           <p className="text-muted-foreground mb-2 leading-snug">{description}</p>
           <div className="bg-secondary rounded p-1.5 border border-border">
             <span className="text-[9px] text-emerald-500 font-bold uppercase block mb-0.5">Acción Recomendada:</span>
             <p className="text-[10px] text-foreground leading-tight">{advice}</p>
           </div>
        </div>
      )}
    </div>
  );
};

// --- COMPONENTES INTELIGENCIA ---

const MomentumDetector = ({ signals }: { signals: BuyingSignal[] }) => {
  if (signals.length === 0) return null;
  return (
    <div className="mb-4 bg-primary/5 rounded-lg border border-primary/10 p-3 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-16 h-16 bg-primary/20 rounded-full blur-2xl opacity-20 -mr-8 -mt-8"></div>
      <h4 className="text-[10px] font-bold text-primary uppercase tracking-wider mb-2 flex items-center gap-1.5">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary/75 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
        </span>
        Momentum & Señales de Compra
        <ContextHelp 
           title="Momentum Detector"
           description="Eventos recientes que crean una necesidad urgente en el cliente."
           advice="Usa estas noticias en tu primera frase para captar su atención."
        />
      </h4>
      <div className="space-y-2">
        {signals.map((sig, i) => (
          <div key={i} className="flex items-start gap-2 bg-card p-2 rounded border border-border/50 shadow-sm">
            <Zap className={`w-3.5 h-3.5 mt-0.5 ${sig.impact === 'Alto' ? 'text-amber-500 fill-amber-500/50' : 'text-muted-foreground/50'}`} />
            <div>
              <p className="text-xs font-medium text-foreground leading-snug">{sig.signal}</p>
              <p className="text-[9px] text-muted-foreground mt-0.5">Detectado: {sig.detected_at}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const SalesCoachCard = ({ psychology }: { psychology: SalesPsychology }) => {
  return (
    <div className="mb-4 bg-gradient-to-br from-foreground to-gray-800 text-background p-4 rounded-xl shadow-lg relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
        <BrainCircuit className="w-16 h-16" />
      </div>
      
      <div className="flex items-center gap-2 mb-3 text-primary">
        <Lightbulb className="w-4 h-4" />
        <h4 className="text-[10px] font-bold uppercase tracking-wider">Coach de Ventas IA</h4>
        <ContextHelp 
            title="Psicología de Ventas"
            description="Análisis del tono de marca para adaptar tu discurso."
            advice="Imita su estilo. Si son formales, sé formal. Si son 'eco', habla de valores."
        />
      </div>

      <div className="space-y-3 relative z-10">
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-white/10 p-2 rounded border border-white/10">
            <span className="text-[9px] text-muted-foreground uppercase block mb-0.5">Tono Sugerido</span>
            <span className="text-xs font-bold text-primary">{psychology.tone}</span>
          </div>
          <div className="bg-white/10 p-2 rounded border border-white/10">
            <span className="text-[9px] text-muted-foreground uppercase block mb-0.5">Foco Principal</span>
            <span className="text-xs font-bold text-emerald-400">{psychology.focus}</span>
          </div>
        </div>
        
        <div className="bg-white/5 p-2 rounded border-l-2 border-amber-400">
          <span className="text-[9px] text-amber-400 uppercase block mb-1 font-bold">Pitch de Entrada</span>
          <p className="text-xs text-background/80 italic leading-relaxed">"{psychology.suggested_pitch}"</p>
        </div>
      </div>
    </div>
  );
};

// --- NUEVO COMPONENTE: PESTAÑA DEDICADA DE UBICACIÓN ---
const LocationView = ({ location, companyName }: { location: Lead['location_data'], companyName: string }) => {
  if (!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) {
    return (
      <div className="flex items-center justify-center h-full bg-secondary/50 rounded-lg text-muted-foreground">
        Google Maps API Key is missing.
      </div>
    );
  }

  return (
    <div className="animate-in fade-in slide-in-from-right-4 duration-500 h-full flex flex-col">
      <div className="bg-secondary rounded-lg border border-border overflow-hidden relative mb-4 h-48 group shadow-inner">
        <APIProvider apiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}>
          <Map
            defaultCenter={location.coordenadas}
            defaultZoom={14}
            mapId="c833b1282a5c9339"
            gestureHandling={'greedy'}
            disableDefaultUI={true}
            className="w-full h-full"
          >
            <AdvancedMarker position={location.coordenadas}>
              <Pin
                background={'hsl(var(--primary))'}
                borderColor={'white'}
                glyphColor={'white'}
              />
            </AdvancedMarker>
          </Map>
        </APIProvider>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-secondary/50 p-3 rounded-lg border border-border/50 flex flex-col justify-center">
          <div className="flex items-center gap-2 mb-1">
            {location.is_industrial_polygon ? <Truck className="w-4 h-4 text-emerald-600" /> : <Car className="w-4 h-4 text-amber-500" />}
            <span className="text-[10px] font-bold text-muted-foreground uppercase">Accesibilidad</span>
          </div>
          <div className="text-xs font-bold text-foreground">
            {location.is_industrial_polygon ? 'Apto Tráiler / Contenedor' : 'Restringido: Solo Furgoneta'}
          </div>
        </div>

        <div className="bg-secondary/50 p-3 rounded-lg border border-border/50 flex flex-col justify-center">
          <div className="flex items-center gap-2 mb-1">
            <Ban className="w-4 h-4 text-rose-500" />
            <span className="text-[10px] font-bold text-muted-foreground uppercase">Zona ZBE</span>
          </div>
          <div className="text-xs font-bold text-foreground">
            {location.is_industrial_polygon ? 'Sin Restricciones' : 'Etiqueta ECO Obligatoria'}
          </div>
        </div>

        <div className="bg-secondary/50 p-3 rounded-lg border border-border/50 flex flex-col justify-center">
          <div className="flex items-center gap-2 mb-1">
            <Navigation className="w-4 h-4 text-primary" />
            <span className="text-[10px] font-bold text-muted-foreground uppercase">Última Milla</span>
          </div>
          <div className="text-xs font-bold text-foreground">
            {location.distance_to_hub} desde base
          </div>
        </div>

        <div className="bg-secondary/50 p-3 rounded-lg border border-border/50 flex flex-col justify-center">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-blue-500" />
            <span className="text-[10px] font-bold text-muted-foreground uppercase">Recogida Ideal</span>
          </div>
          <div className="text-xs font-bold text-foreground">
            {location.is_industrial_polygon ? 'Flexible (08:00 - 19:00)' : 'Mañanas (08:00 - 13:00)'}
          </div>
        </div>
      </div>

      <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 mt-auto">
        <div className="flex gap-2 items-start">
          <Lightbulb className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="text-[10px] font-bold text-primary/90 uppercase mb-0.5">Estrategia de Ubicación</h4>
            <p className="text-[10px] text-primary/80 leading-snug">
              {location.is_industrial_polygon
                ? "Al estar en polígono, usa esto a tu favor: 'Podemos pasar a recoger vuestros pedidos a última hora de la tarde para que salgan el mismo día'."
                : "Zona urbana complicada. Argumento clave: 'Nuestra flota eléctrica accede a tu puerta sin multas ni restricciones horarias'."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};


// --- DAFO MATRIX (Restaurado) ---
const DAFOMatrix = ({ dafo }: { dafo: DAFO }) => {
  return (
    <div className="dafo-grid mb-4">
      <div className="bg-emerald-500/10 p-2 rounded border border-emerald-500/20">
        <h5 className="text-[9px] font-bold text-emerald-700 uppercase flex items-center gap-1 mb-1"><ThumbsUp className="w-3 h-3"/> Fortalezas</h5>
        <ul className="list-disc pl-3 text-[10px] text-muted-foreground">{dafo.fortalezas.map(i => <li key={i}>{i}</li>)}</ul>
      </div>
      <div className="bg-red-500/10 p-2 rounded border border-red-500/20">
        <h5 className="text-[9px] font-bold text-red-700 uppercase flex items-center gap-1 mb-1"><ThumbsDown className="w-3 h-3"/> Debilidades</h5>
        <ul className="list-disc pl-3 text-[10px] text-muted-foreground">{dafo.debilidades.map(i => <li key={i}>{i}</li>)}</ul>
      </div>
      <div className="bg-primary/10 p-2 rounded border border-primary/20">
        <h5 className="text-[9px] font-bold text-primary/80 uppercase flex items-center gap-1 mb-1"><Zap className="w-3 h-3"/> Oportunidades</h5>
        <ul className="list-disc pl-3 text-[10px] text-muted-foreground">{dafo.oportunidades.map(i => <li key={i}>{i}</li>)}</ul>
      </div>
      <div className="bg-amber-500/10 p-2 rounded border border-amber-500/20">
        <h5 className="text-[9px] font-bold text-amber-700 uppercase flex items-center gap-1 mb-1"><AlertTriangle className="w-3 h-3"/> Amenazas</h5>
        <ul className="list-disc pl-3 text-[10px] text-muted-foreground">{dafo.amenazas.map(i => <li key={i}>{i}</li>)}</ul>
      </div>
    </div>
  );
};

// --- COMPONENTES VISUALES INTERACTIVOS ---

const InteractiveRadarChart = ({ data }: { data: RadarData }) => {
  const [hoveredPoint, setHoveredPoint] = useState<{label: string, value: number, x: number, y: number} | null>(null);
  
  const size = 180;
  const center = size / 2;
  const radius = 60;
  const metrics = [
    { key: 'crecimiento', label: 'Crecimiento' },
    { key: 'tecnologia', label: 'Tech' },
    { key: 'ubicacion', label: 'Ubicación' },
    { key: 'logistica', label: 'Logística' },
    { key: 'marca', label: 'Marca' },
  ];
  const angleStep = (Math.PI * 2) / 5;
  const getPoint = (index: number, value: number) => {
    const angle = (index * angleStep) - (Math.PI / 2);
    const x = center + (radius * (value / 100)) * Math.cos(angle);
    const y = center + (radius * (value / 100)) * Math.sin(angle);
    return {x, y, str: `${x},${y}`};
  };
  
  const dataPoints = metrics.map((m, i) => getPoint(i, (data as any)[m.key]).str).join(' ');
  const bgPoints = metrics.map((m, i) => getPoint(i, 100).str).join(' ');

  return (
    <div className="relative flex flex-col justify-center items-center py-4">
       <div className="flex items-center gap-1 mb-2">
         <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Equilibrio Estratégico</h4>
         <ContextHelp 
            title="Radar de Equilibrio"
            description="Visualiza qué tan completa es la empresa en 5 áreas clave."
            advice="Pasa el ratón por los puntos para ver la puntuación exacta."
         />
       </div>
      <div className="relative">
        <svg width={size} height={size} className="overflow-visible">
            <polygon points={bgPoints} fill="none" stroke="hsl(var(--border))" strokeWidth="1" />
            <polygon points={metrics.map((m, i) => getPoint(i, 50).str).join(' ')} fill="none" stroke="hsl(var(--border))" strokeDasharray="4 4" strokeWidth="1" />
            {metrics.map((m, i) => {
            const endPoint = getPoint(i, 100);
            return <line key={i} x1={center} y1={center} x2={endPoint.x} y2={endPoint.y} stroke="hsl(var(--border))" strokeWidth="1" />;
            })}
            <polygon points={dataPoints} fill="hsla(var(--primary), 0.2)" stroke="hsl(var(--primary))" strokeWidth="2" className="drop-shadow-md" />
            
            {/* Puntos Interactivos */}
            {metrics.map((m, i) => {
            const pt = getPoint(i, (data as any)[m.key]);
            const isHovered = hoveredPoint?.label === m.label;
            return (
                <circle 
                    key={i} 
                    cx={pt.x} 
                    cy={pt.y} 
                    r={isHovered ? 6 : 4} 
                    fill={isHovered ? "hsl(var(--primary))" : "hsla(var(--primary), 0.8)"} 
                    className="cursor-pointer transition-all duration-200"
                    onMouseEnter={() => setHoveredPoint({label: m.label, value: (data as any)[m.key], x: pt.x, y: pt.y})}
                    onMouseLeave={() => setHoveredPoint(null)}
                />
            );
            })}
            
            {/* Labels */}
            {metrics.map((m, i) => {
            const angle = (index: number) => (index * angleStep) - (Math.PI / 2);
            const x = center + (radius + 20) * Math.cos(angle(i));
            const y = center + (radius + 15) * Math.sin(angle(i));
            return <text key={i} x={x} y={y} textAnchor="middle" className="text-[9px] uppercase font-bold fill-muted-foreground pointer-events-none" dominantBaseline="middle">{m.label}</text>;
            })}
        </svg>

        {/* Tooltip Flotante del Radar */}
        {hoveredPoint && (
            <div 
                className="absolute z-10 bg-foreground text-background text-[10px] px-2 py-1 rounded shadow-lg pointer-events-none transform -translate-x-1/2 -translate-y-full mt-[-8px]"
                style={{ left: hoveredPoint.x, top: hoveredPoint.y }}
            >
                <span className="font-bold">{hoveredPoint.label}:</span> {hoveredPoint.value}/100
            </div>
        )}
      </div>
    </div>
  );
};

const InteractiveTrendChart = () => {
    const [hoveredBar, setHoveredBar] = useState<number | null>(null);
    const data = [
        { q: "Q4 '21", val: 30, context: "Inicio de actividad" },
        { q: "Q1 '22", val: 45, context: "Crecimiento orgánico" },
        { q: "Q2 '22", val: 40, context: "Estacionalidad baja" },
        { q: "Q3 '22", val: 55, context: "Campaña Vuelta al Cole" },
        { q: "Q4 '22", val: 70, context: "Black Friday + Navidad" },
        { q: "Q1 '23", val: 65, context: "Rebajas de Enero" },
        { q: "Q2 '23", val: 80, context: "Lanzamiento Nueva Línea" },
        { q: "Q3 '23", val: 95, context: "Expansión Internacional" },
    ];

    return (
        <div className="bg-secondary/50 p-3 rounded-lg border border-border/50">
            <div className="flex items-center justify-between mb-4">
                <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" /> Tendencia Anual Interactiva
                </h4>
                <ContextHelp 
                title="Histórico de Tráfico"
                description="Evolución estimada basada en huella digital y tráfico web."
                advice="Pasa el mouse por las barras para ver el contexto de cada pico."
                />
            </div>
            <div className="flex items-end gap-1 h-24 pb-1 border-b border-border relative">
                {data.map((d, i) => (
                    <div 
                        key={i} 
                        className="flex-1 flex flex-col justify-end group relative h-full"
                        onMouseEnter={() => setHoveredBar(i)}
                        onMouseLeave={() => setHoveredBar(null)}
                    >
                        {/* Tooltip de la Barra */}
                        {hoveredBar === i && (
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-32 bg-foreground text-background text-[9px] p-2 rounded z-20 pointer-events-none text-center shadow-xl">
                                <div className="font-bold text-primary mb-0.5">{d.q}</div>
                                <div className="mb-1">Índice: {d.val}</div>
                                <div className="italic text-muted-foreground leading-tight">"{d.context}"</div>
                                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 -mb-1 border-4 border-transparent border-t-foreground"></div>
                            </div>
                        )}
                        
                        <div 
                            className={`w-full rounded-t-sm transition-all duration-300 ${hoveredBar === i ? 'bg-primary' : 'bg-primary/30'}`} 
                            style={{ height: `${d.val}%` }}
                        ></div>
                        <div className="text-[8px] text-muted-foreground text-center mt-1 opacity-0 group-hover:opacity-100 transition-opacity absolute top-full left-0 right-0">
                            {d.q}
                        </div>
                    </div>
                ))}
            </div>
            <div className="flex justify-between text-[9px] text-muted-foreground mt-2">
                <span>2021</span>
                <span>Actualidad</span>
            </div>
        </div>
    );
};

const VisualAnalyticsView = ({ lead }: { lead: Lead }) => {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
      
      {/* 1. Radar Chart Interactivo */}
      <div className="bg-secondary/30 rounded-xl border border-border/50 p-2">
        <InteractiveRadarChart data={lead.radar} />
      </div>

      {/* 2. Score Breakdown Bars con Tooltips Nativos */}
      <div>
         <div className="flex items-center justify-between mb-3">
            <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <BarChart3 className="w-3 h-3" /> Desglose del Éxito
            </h4>
         </div>
         <div className="space-y-3">
            {[
              { label: "Escalabilidad", val: lead.score_breakdown.scalability, color: "bg-blue-500", desc: "Capacidad de la empresa para asumir x10 pedidos sin romper stock." },
              { label: "Dolor Logístico", val: lead.score_breakdown.logistics_pain, color: "bg-rose-500", desc: "Nivel de urgencia detectado en quejas de clientes y foros." },
              { label: "Solvencia Digital", val: lead.score_breakdown.digital_solvency, color: "bg-emerald-500", desc: "Calidad tecnológica de su e-commerce (CMS, velocidad, UX)." },
              { label: "Facilidad de Cierre", val: lead.score_breakdown.closing_ease, color: "bg-amber-500", desc: "Accesibilidad del decisor clave (LinkedIn, Email directo)." }
            ].map((item, i) => (
              <div key={i} className="group relative cursor-help">
                <div className="flex justify-between text-[10px] mb-1">
                  <span className="text-muted-foreground font-medium">{item.label}</span>
                  <span className="font-bold text-foreground">{item.val}%</span>
                </div>
                <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full ${item.color} transition-all duration-1000 ease-out`} 
                    style={{ width: `${item.val}%` }}
                  ></div>
                </div>
                {/* Tooltip Hover */}
                <div className="absolute z-20 left-1/2 -translate-x-1/2 -top-8 bg-foreground text-background text-[9px] px-3 py-1.5 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none w-48 text-center shadow-lg">
                  {item.desc}
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 -mb-1 border-4 border-transparent border-t-foreground"></div>
                </div>
              </div>
            ))}
         </div>
      </div>

      {/* 3. Financial Trend Interactive */}
      <InteractiveTrendChart />

    </div>
  );
};

// --- COMPONENTE DE FUENTES ---

const SourcesView = ({ sources }: { sources: Source[] }) => {
    return (
        <div className="animate-in fade-in slide-in-from-right-4 duration-500 h-full flex flex-col">
            <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 mb-4 flex gap-3 items-start">
                <ShieldCheck className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <div>
                    <h4 className="text-xs font-bold text-primary/90 mb-1">Transparencia Total IA</h4>
                    <p className="text-[10px] text-primary/80 leading-relaxed">
                        Estas son todas las huellas digitales que nuestra IA ha rastreado para construir este perfil. Cada dato está verificado.
                    </p>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-3">
                {sources.map((src, i) => (
                    <div key={i} className="group bg-card border border-border rounded-lg p-3 hover:border-primary/30 hover:shadow-md transition-all">
                        <div className="flex justify-between items-start mb-1">
                            <div className="flex items-center gap-2">
                                {src.type === 'web' && <Globe className="w-3.5 h-3.5 text-blue-400" />}
                                {src.type === 'social' && <Share2 className="w-3.5 h-3.5 text-pink-400" />}
                                {src.type === 'legal' && <FileText className="w-3.5 h-3.5 text-muted-foreground" />}
                                {src.type === 'news' && <Newspaper className="w-3.5 h-3.5 text-purple-400" />}
                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{src.type}</span>
                            </div>
                            <span className="text-[9px] text-muted-foreground">{src.retrievedAt}</span>
                        </div>
                        
                        <a href={src.url} target="_blank" rel="noopener noreferrer" className="block mb-2 group-hover:text-primary transition-colors">
                            <h4 className="text-xs font-bold text-foreground leading-snug flex items-center gap-1">
                                {src.title || "Fuente sin título"}
                                <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </h4>
                            <p className="text-[10px] text-muted-foreground truncate">{src.url}</p>
                        </a>

                        <div className="flex items-center justify-between border-t border-border/50 pt-2 mt-2">
                            <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-medium text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
                                    {src.toolUsed}
                                </span>
                            </div>
                            {src.relevance === 'Alta' && (
                                <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded-full">
                                    <CheckCircle2 className="w-3 h-3" /> Verificado
                                </span>
                            )}
                        </div>
                    </div>
                ))}
            </div>
            
            <div className="mt-2 text-center">
                 <button className="text-[10px] text-muted-foreground hover:text-primary underline">Descargar informe completo de auditoría (PDF)</button>
            </div>
        </div>
    );
};

// --- CALCULADORA ---
const ImpactCalculator = ({ financials }: { financials: Lead['financials'] }) => {
  const [shipments, setShipments] = useState(1200);
  const [avgCost, setAvgCost] = useState(5.50);

  // Cálculos de experto
  const annualLogisticsSpend = shipments * avgCost * 12;
  const potentialOptimization = annualLogisticsSpend * 0.15; 

  const getTier = () => {
    if (shipments < 500) return { label: "Small Business", color: "text-muted-foreground" };
    if (shipments < 2500) return { label: "Mid-Market Target", color: "text-emerald-400 font-bold" };
    return { label: "Enterprise Account", color: "text-primary font-bold" };
  };

  const tier = getTier();

  return (
    <div className="bg-foreground text-background rounded-xl p-5 shadow-lg mb-4 flex flex-col h-full border border-border/20">
      
      {/* Header Estratégico */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-border/20">
        <div className="flex items-center gap-2 text-primary text-xs font-bold uppercase tracking-wider">
          <PieChart className="w-4 h-4" /> Simulador de Rentabilidad
        </div>
        <div className={`text-[10px] uppercase tracking-widest ${tier.color}`}>
          {tier.label}
        </div>
      </div>
      
      {/* DATOS REALES (REFERENCIA) */}
      <div className="grid grid-cols-2 gap-3 mb-5">
         <div className="bg-secondary/10 p-2 rounded border border-border/10">
            <div className="flex items-center gap-1.5 mb-1">
               <Database className="w-3 h-3 text-emerald-400" />
               <span className="text-[10px] text-muted-foreground uppercase font-bold">Facturación Real</span>
            </div>
            <div className="text-xs font-bold text-background">{financials.revenue_range}</div>
         </div>
         <div className="bg-secondary/10 p-2 rounded border border-border/10">
            <div className="flex items-center gap-1.5 mb-1">
               <TrendingUp className="w-3 h-3 text-emerald-400" />
               <span className="text-[10px] text-muted-foreground uppercase font-bold">Crecimiento</span>
            </div>
            <div className="text-xs font-bold text-background">{financials.growth_yoy}</div>
         </div>
      </div>

      {/* Insight Educativo para Álvaro */}
      <div className="bg-primary/10 rounded-lg p-3 mb-5 border border-primary/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-2 opacity-10"><BrainCircuit className="w-12 h-12 text-background" /></div>
        <div className="flex gap-2 relative z-10">
            <div className="mt-0.5"><Zap className="w-4 h-4 text-amber-400" /></div>
            <div>
                <p className="text-[11px] text-background/80 font-medium leading-snug">
                   <strong className="text-background">Tip de Experto:</strong> Usa los datos reales de arriba para ajustar el simulador.
                </p>
                <p className="text-[10px] text-muted-foreground mt-1">
                   Si facturan {financials.revenue_range}, su volumen logístico probablemente sea alto. Ajusta los envíos para ver el ahorro real.
                </p>
            </div>
        </div>
      </div>

      {/* Controles */}
      <div className="space-y-6 flex-1">
        
        {/* Slider Envíos */}
        <div>
          <div className="flex justify-between text-xs mb-2">
            <span className="text-muted-foreground">Volumen Mensual (Simulado)</span>
            <span className="font-bold text-lg text-background">{shipments} <span className="text-xs font-normal text-muted-foreground">envíos</span></span>
          </div>
          <input 
            type="range" min="100" max="5000" step="100" 
            value={shipments} onChange={(e) => setShipments(parseInt(e.target.value))}
            className="w-full h-2 bg-secondary/20 rounded-lg appearance-none cursor-pointer accent-primary hover:accent-primary/80"
          />
        </div>

        {/* Slider Coste Medio (Avanzado) */}
        <div>
          <div className="flex justify-between text-xs mb-2">
            <span className="text-muted-foreground">Coste Logístico Actual (Est.)</span>
            <span className="font-bold text-background">{avgCost.toFixed(2)}€ <span className="text-xs font-normal text-muted-foreground">/envío</span></span>
          </div>
          <input 
            type="range" min="3.00" max="10.00" step="0.10" 
            value={avgCost} onChange={(e) => setAvgCost(parseFloat(e.target.value))}
            className="w-full h-1.5 bg-secondary/20 rounded-lg appearance-none cursor-pointer accent-secondary"
          />
        </div>
      </div>

      {/* Resultados de Impacto */}
      <div className="mt-6 space-y-3">
        <div className="flex justify-between items-end p-3 bg-secondary/10 rounded-lg border border-border/10">
          <div className="text-[10px] text-muted-foreground uppercase tracking-widest mb-0.5">Gasto Anual Actual</div>
          <div className="text-xl font-bold text-background">
            {new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(annualLogisticsSpend)}
          </div>
        </div>

        <div className="relative group">
           <div className="absolute inset-0 bg-emerald-500/20 blur-md rounded-lg group-hover:bg-emerald-500/30 transition-all"></div>
           <div className="relative flex justify-between items-center p-4 bg-gradient-to-r from-emerald-900/80 to-foreground rounded-lg border border-emerald-500/50">
              <div>
                <div className="text-[10px] text-emerald-300 uppercase font-bold tracking-widest mb-0.5 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> Tu Propuesta de Ahorro
                </div>
                <div className="text-[9px] text-muted-foreground">Optimizando un 15%</div>
              </div>
              <div className="text-2xl font-black text-emerald-400">
                {new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(potentialOptimization)}
              </div>
           </div>
        </div>
      </div>

    </div>
  );
};

// --- ORACLE CHAT ---
const OracleChat = ({ companyName }: { companyName: string }) => {
  const [msgs, setMsgs] = useState<{role: 'user'|'ai', text: string}[]>([
    { role: 'ai', text: `¡Hola! Soy Hive 🐝. He analizado a ${companyName} a fondo. Pregúntame lo que quieras para preparar tu reunión.` }
  ]);
  const questions = ["¿Tienen deudas?", "¿Qué opinan sus clientes?", "¿Quién es su competencia?"];
  const handleAsk = (q: string) => {
    setMsgs([...msgs, { role: 'user', text: q }, { role: 'ai', text: "Analizando bases de datos en tiempo real... (Simulación)" }]);
  };

  return (
    <div className="bg-secondary/50 rounded-lg p-3 h-64 flex flex-col border border-border shadow-inner">
      <div className="flex-1 overflow-y-auto space-y-2 mb-2 custom-scrollbar pr-1">
        {msgs.map((m, i) => (
          <div key={i} className={`text-xs p-2 rounded-lg max-w-[90%] shadow-sm ${m.role === 'ai' ? 'bg-card border border-border/50 self-start text-foreground' : 'bg-primary text-primary-foreground self-end ml-auto'}`}>
            {m.role === 'ai' && <span className="block text-[9px] font-bold text-primary mb-1">HIVE AI</span>}
            {m.text}
          </div>
        ))}
      </div>
      <div className="mt-auto">
        <div className="flex gap-1 overflow-x-auto pb-2 custom-scrollbar">
          {questions.map((q, i) => (
            <button key={i} onClick={() => handleAsk(q)} className="whitespace-nowrap px-2 py-1 bg-card border border-border rounded-full text-[10px] text-primary hover:bg-primary/10">
              {q}
            </button>
          ))}
        </div>
        <div className="relative">
            <input type="text" placeholder="Pregúntale a Hive..." className="w-full text-xs p-2 pr-8 rounded border border-border focus:outline-none focus:border-primary" />
            <Send className="w-3 h-3 text-muted-foreground absolute right-2 top-2.5" />
        </div>
      </div>
    </div>
  );
};

// --- COMPONENTE DE VERIFICACIÓN DE CONTACTO ---

const ContactVerificationModal = ({ 
  type, 
  value, 
  source, 
  onClose 
}: { 
  type: 'email' | 'phone' | 'linkedin', 
  value: string, 
  source: string, 
  onClose: () => void 
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getIcon = () => {
    if (type === 'email') return <Mail className="w-8 h-8 text-primary" />;
    if (type === 'phone') return <Phone className="w-8 h-8 text-emerald-600" />;
    return <Linkedin className="w-8 h-8 text-[#0077b5]" />;
  };

  const getTitle = () => {
    if (type === 'email') return 'Dirección de Correo';
    if (type === 'phone') return 'Número de Teléfono';
    return 'Perfil de LinkedIn';
  };

  return (
    <div className="absolute inset-0 z-50 bg-background/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in-95 duration-200 rounded-2xl">
      <button onClick={onClose} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
        <X className="w-5 h-5" />
      </button>

      <div className={`p-4 rounded-full bg-secondary mb-4 border shadow-sm ${type === 'email' ? 'border-primary/20' : type === 'phone' ? 'border-emerald-500/20' : 'border-blue-500/20'}`}>
        {getIcon()}
      </div>

      <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-1">{getTitle()}</h3>
      <div className="text-xl font-bold text-foreground mb-6 select-all break-all px-4">
        {value}
      </div>

      <div className="w-full bg-primary/10 border border-primary/20 rounded-lg p-3 mb-6 text-left">
        <div className="flex items-center gap-2 mb-1">
          <ShieldCheck className="w-4 h-4 text-primary" />
          <span className="text-xs font-bold text-primary/90">Fuente Verificada por IA</span>
        </div>
        <p className="text-xs text-muted-foreground pl-6">
          Obtenido de: <span className="font-semibold">{source}</span>
        </p>
      </div>

      <div className="flex gap-3 w-full">
        <button 
          onClick={handleCopy} 
          className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-card border border-border hover:border-primary/50 rounded-xl text-sm font-semibold text-foreground transition-all shadow-sm hover:shadow"
        >
          {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Copiado' : 'Copiar'}
        </button>
        {type === 'linkedin' ? (
          <a 
            href={value} 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#0077b5] text-white rounded-xl text-sm font-semibold hover:bg-[#006097] transition-all shadow-md"
          >
            <ExternalLink className="w-4 h-4" />
            Abrir Perfil
          </a>
        ) : (
          <a 
             href={type === 'email' ? `mailto:${value}` : `tel:${value}`}
             className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-foreground text-background rounded-xl text-sm font-semibold hover:bg-gray-800 transition-all shadow-md"
          >
            <ExternalLink className="w-4 h-4" />
            {type === 'email' ? 'Abrir Mail' : 'Llamar'}
          </a>
        )}
      </div>
    </div>
  );
};

// --- TARJETA PRINCIPAL OPTIMIZADA ---

const LeadComparisonCard = ({ lead, isWinner }: { lead: Lead, isWinner?: boolean }) => {
  const [viewMode, setViewMode] = useState<'overview' | 'visual' | 'sources' | 'location' | 'chat' | 'calc'>('overview');
  const [isSaved, setIsSaved] = useState(false);
  
  const [verifyType, setVerifyType] = useState<'email' | 'phone' | 'linkedin' | null>(null);

  const handleVerify = (type: 'email' | 'phone' | 'linkedin') => {
    if (type === 'email' && !lead.contact_info.email) return;
    if (type === 'phone' && !lead.contact_info.phone) return;
    if (type === 'linkedin' && !lead.contact_info.linkedin_url) return;
    setVerifyType(type);
  };

  return (
    <div className={`relative flex flex-col h-full bg-card rounded-2xl border transition-all duration-500 group ${isWinner ? 'border-primary shadow-2xl shadow-primary/20 scale-[1.01] z-10' : 'border-border shadow-lg hover:border-border/80'}`}>
      
      {/* Etiqueta Flotante Winner */}
      {isWinner && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20 bg-primary text-primary-foreground px-6 py-1.5 rounded-full shadow-lg flex items-center gap-2 font-bold text-sm tracking-wide animate-pulse">
          <Trophy className="w-4 h-4" /> OPCIÓN RECOMENDADA
        </div>
      )}

      {/* Header Compacto */}
      <div className="p-5 border-b border-border bg-gradient-to-b from-secondary/30 to-card rounded-t-2xl">
        <div className="flex justify-between items-start">
            <div>
                <h2 className="text-xl font-bold text-foreground">{lead.empresa}</h2>
                <div className="flex gap-2 mt-1">
                   <a href={lead.web} target="_blank" className="text-xs text-muted-foreground hover:text-primary flex items-center gap-0.5"><ExternalLink className="w-3 h-3"/> Web</a>
                   {lead.contact_info.linkedin_url && (
                     <button onClick={() => handleVerify('linkedin')} className="text-xs text-muted-foreground hover:text-[#0077b5] flex items-center gap-0.5"><Linkedin className="w-3 h-3"/> LinkedIn</button>
                   )}
                </div>
            </div>
            <div className={`flex flex-col items-center justify-center w-12 h-12 rounded-xl border-2 font-bold text-lg ${lead.score > 80 ? 'border-emerald-500 text-emerald-600 bg-emerald-500/10' : 'border-amber-500 text-amber-600 bg-amber-500/10'}`}>
                {lead.score}
            </div>
        </div>
        
        {/* IA Insight Pill */}
        <div className="mt-3 bg-primary/5 p-2 rounded-lg border border-primary/10 flex gap-2 items-start">
            <BrainCircuit className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            <p className="text-xs text-foreground/80 leading-snug font-medium">{lead.resumen_ia}</p>
        </div>
      </div>

      {/* Navegación Interna de la Tarjeta */}
      <div className="flex border-b border-border px-2 overflow-x-auto custom-scrollbar">
         <button onClick={() => setViewMode('overview')} className={`flex-1 py-3 px-2 text-[10px] font-bold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap ${viewMode === 'overview' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
           <BarChart3 className="w-3.5 h-3.5 inline mr-1 mb-0.5"/> Datos
         </button>
         <button onClick={() => setViewMode('visual')} className={`flex-1 py-3 px-2 text-[10px] font-bold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap ${viewMode === 'visual' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
           <Gauge className="w-3.5 h-3.5 inline mr-1 mb-0.5"/> Gráficos
         </button>
         <button onClick={() => setViewMode('sources')} className={`flex-1 py-3 px-2 text-[10px] font-bold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap ${viewMode === 'sources' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
           <ShieldCheck className="w-3.5 h-3.5 inline mr-1 mb-0.5"/> Fuentes
         </button>
         <button onClick={() => setViewMode('location')} className={`flex-1 py-3 px-2 text-[10px] font-bold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap ${viewMode === 'location' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
           <MapIcon className="w-3.5 h-3.5 inline mr-1 mb-0.5"/> Ubicación
         </button>
         <button onClick={() => setViewMode('calc')} className={`flex-1 py-3 px-2 text-[10px] font-bold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap ${viewMode === 'calc' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
           <Calculator className="w-3.5 h-3.5 inline mr-1 mb-0.5"/> Calc
         </button>
         <button onClick={() => setViewMode('chat')} className={`flex-1 py-3 px-2 text-[10px] font-bold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap ${viewMode === 'chat' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
           <MessageCircle className="w-3.5 h-3.5 inline mr-1 mb-0.5"/> Hive
         </button>
      </div>

      {/* Contenido Dinámico */}
      <div className="flex-1 p-4 bg-card relative min-h-[350px]">
        
        {/* MODAL DE VERIFICACIÓN (Overlay) */}
        {verifyType && (
          <ContactVerificationModal 
            type={verifyType}
            value={
              verifyType === 'email' ? lead.contact_info.email! :
              verifyType === 'phone' ? lead.contact_info.phone! :
              lead.contact_info.linkedin_url!
            }
            source={
              verifyType === 'email' ? (lead.contact_info.email_source || "Web") :
              verifyType === 'phone' ? (lead.contact_info.phone_source || "Web") :
              (lead.contact_info.linkedin_source || "Búsqueda")
            }
            onClose={() => setVerifyType(null)}
          />
        )}

        {viewMode === 'overview' && (
          <div className="animate-in fade-in slide-in-from-left-2 duration-300 space-y-4">
             
             {/* 1. SEÑALES DE MOMENTUM (URGENTE) */}
             <MomentumDetector signals={lead.buying_signals} />

             {/* 2. COACH DE VENTAS (PSICOLOGÍA) */}
             <SalesCoachCard psychology={lead.sales_psychology} />

             {/* 3. DAFO MATRIX */}
             <div>
                <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
                   Matriz Estratégica
                   <ContextHelp 
                      title="Análisis DAFO"
                      description="Resumen de Debilidades, Amenazas, Fortalezas y Oportunidades."
                      advice="Usa 'Debilidades' para ofrecer soluciones y 'Oportunidades' para proponer crecimiento."
                   />
                </h4>
                <DAFOMatrix dafo={lead.dafo} />
             </div>

             {/* Métricas Clave */}
             <div className="grid grid-cols-2 gap-3">
                <div className="p-2 bg-secondary/50 rounded border border-border/50">
                    <div className="text-[10px] text-muted-foreground font-bold uppercase">Facturación</div>
                    <div className="text-sm font-bold text-foreground">{lead.financials.revenue_range}</div>
                    <div className="text-[9px] text-emerald-600 flex items-center gap-0.5 font-bold"><TrendingUp className="w-3 h-3"/> {lead.financials.growth_yoy}</div>
                </div>
                <div className="p-2 bg-secondary/50 rounded border border-border/50">
                    <div className="text-[10px] text-muted-foreground font-bold uppercase">Tecnología</div>
                    <div className="text-sm font-bold text-foreground truncate" title={lead.metrics.tecnologia}>{lead.metrics.tecnologia}</div>
                    <div className="text-[9px] text-primary font-bold">Integración Fácil</div>
                </div>
             </div>
             
             {/* Contacto Directo */}
             <div className="bg-gradient-to-r from-secondary/30 to-card p-3 rounded-lg border border-border/50 flex items-center gap-3">
                 <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs border border-primary/20">
                     {lead.contact_info.avatar_initials}
                 </div>
                 <div className="flex-1">
                     <div className="text-xs font-bold text-foreground">{lead.contact_info.name}</div>
                     <div className="text-[10px] text-muted-foreground">{lead.contact_info.role}</div>
                 </div>
                 <div className="flex gap-1">
                     <button onClick={() => handleVerify('email')} className="p-1.5 hover:bg-primary/10 rounded text-primary" title="Verificar Email"><Copy className="w-3.5 h-3.5"/></button>
                     <button onClick={() => handleVerify('linkedin')} className="p-1.5 hover:bg-primary/10 rounded text-primary" title="Verificar LinkedIn"><Linkedin className="w-3.5 h-3.5"/></button>
                 </div>
             </div>
          </div>
        )}

        {/* PESTAÑA: GRÁFICOS INTERACTIVOS */}
        {viewMode === 'visual' && (
           <VisualAnalyticsView lead={lead} />
        )}

        {/* PESTAÑA: FUENTES */}
        {viewMode === 'sources' && (
           <SourcesView sources={lead.fuentes} />
        )}

        {/* PESTAÑA: UBICACIÓN (NUEVA) */}
        {viewMode === 'location' && (
           <LocationView location={lead.location_data} companyName={lead.empresa} />
        )}

        {viewMode === 'calc' && (
          <div className="animate-in fade-in slide-in-from-right-2 duration-300 h-full flex flex-col justify-center">
             <ImpactCalculator financials={lead.financials} />
          </div>
        )}

        {viewMode === 'chat' && (
          <div className="animate-in fade-in zoom-in-95 duration-300 h-full">
             <OracleChat companyName={lead.empresa} />
          </div>
        )}
      </div>

      {/* Smart Action Bar (Sticky Bottom) - AHORA ACTIVAN VERIFICACIÓN */}
      <div className="p-3 bg-secondary/30 border-t border-border rounded-b-2xl">
         <div className="grid grid-cols-4 gap-2">
            <button 
                onClick={() => handleVerify('email')}
                disabled={!lead.contact_info.email}
                className="col-span-1 flex flex-col items-center justify-center p-2 rounded hover:bg-card hover:shadow-sm transition-all text-muted-foreground hover:text-primary disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed"
            >
                <Mail className="w-4 h-4 mb-1" />
                <span className="text-[9px] font-bold">Email</span>
            </button>
            <button 
                onClick={() => handleVerify('linkedin')}
                disabled={!lead.contact_info.linkedin_url}
                className="col-span-1 flex flex-col items-center justify-center p-2 rounded hover:bg-card hover:shadow-sm transition-all text-muted-foreground hover:text-[#0077b5] disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed"
            >
                <Linkedin className="w-4 h-4 mb-1" />
                <span className="text-[9px] font-bold">Conectar</span>
            </button>
            <button 
                onClick={() => handleVerify('phone')}
                disabled={!lead.contact_info.phone}
                className="col-span-1 flex flex-col items-center justify-center p-2 rounded hover:bg-card hover:shadow-sm transition-all text-muted-foreground hover:text-emerald-600 disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed"
            >
                <Phone className="w-4 h-4 mb-1" />
                <span className="text-[9px] font-bold">Llamar</span>
            </button>
            <button 
                onClick={() => setIsSaved(!isSaved)}
                className={`col-span-1 flex flex-col items-center justify-center p-2 rounded shadow-sm transition-all ${isSaved ? 'bg-emerald-500 text-white' : 'bg-foreground text-background hover:bg-gray-800'}`}
            >
                {isSaved ? <CheckCircle2 className="w-4 h-4 mb-1"/> : <Save className="w-4 h-4 mb-1" />}
                <span className="text-[9px] font-bold">{isSaved ? 'Listo' : 'Guardar'}</span>
            </button>
         </div>
      </div>
    </div>
  );
};

// --- PAGINA PRINCIPAL DASHBOARD ---

export default function SearchResultsPage() {
  const router = useRouter();
  const searchQuery = "Marcas de cosmética vegana que vendan en Reino Unido";

  return (
    <>
      <style>{`
          .animate-in {
            animation: animate-in 0.5s ease-out;
          }
          @keyframes animate-in {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .zoom-in-95 { animation: zoom-in-95 0.3s ease-out; }
          @keyframes zoom-in-95 {
            from { opacity: 0; transform: scale(0.95); }
            to { opacity: 1; transform: scale(1); }
          }
          .slide-in-from-left-8 { animation: slide-in-from-left-8 0.5s ease-out; }
          @keyframes slide-in-from-left-8 {
            from { opacity: 0; transform: translateX(-32px); }
            to { opacity: 1; transform: translateX(0); }
          }
          .slide-in-from-right-8 { animation: slide-in-from-right-8 0.5s ease-out; }
          @keyframes slide-in-from-right-8 {
            from { opacity: 0; transform: translateX(32px); }
            to { opacity: 1; transform: translateX(0); }
          }
           .slide-in-from-left-2 { animation: slide-in-from-left-2 0.3s ease-out; }
          @keyframes slide-in-from-left-2 {
            from { opacity: 0; transform: translateX(-8px); }
            to { opacity: 1; transform: translateX(0); }
          }
           .slide-in-from-right-2 { animation: slide-in-from-right-2 0.3s ease-out; }
          @keyframes slide-in-from-right-2 {
            from { opacity: 0; transform: translateX(8px); }
            to { opacity: 1; transform: translateX(0); }
          }
           .slide-in-from-bottom-4 { animation: slide-in-from-bottom-4 0.4s ease-out; }
          @keyframes slide-in-from-bottom-4 {
            from { opacity: 0; transform: translateY(16px); }
            to { opacity: 1; transform: translateY(0); }
          }
           .fade-in { animation: fade-in 0.5s ease-out; }
          @keyframes fade-in {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          .animate-pulse { animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
          @keyframes pulse {
            50% { opacity: .5; }
          }
          .animate-bounce { animation: bounce 1s infinite; }
          @keyframes bounce {
            0%, 100% {
              transform: translateY(-25%);
              animation-timing-function: cubic-bezier(0.8,0,1,1);
            }
            50% {
              transform: none;
              animation-timing-function: cubic-bezier(0,0,0.2,1);
            }
          }
          ${customStyles}
      `}</style>
      <div className="min-h-screen bg-background text-foreground pb-12 selection:bg-primary/10">
        
        {/* Navbar Simplificado y Profesional */}
        <header className="bg-card border-b border-border sticky top-0 z-40 shadow-sm">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => router.push('/dashboard/search')} className="flex items-center gap-1 text-muted-foreground hover:text-primary transition-colors text-xs font-medium bg-secondary/50 hover:bg-primary/10 px-3 py-1.5 rounded-full border border-border hover:border-primary/20">
                <ArrowLeft className="w-3.5 h-3.5" /> Volver al Buscador
              </button>
              
              <div className="h-6 w-px bg-border mx-2 hidden sm:block"></div>
              
              <div className="flex flex-col">
                 <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest flex items-center gap-1">
                    <Target className="w-3 h-3" /> Objetivo del Análisis
                 </span>
                 <h1 className="text-sm font-bold text-foreground truncate max-w-[300px] sm:max-w-md" title={searchQuery}>
                    "{searchQuery}"
                 </h1>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Stats Rápidas (Estética de herramienta profesional) */}
              <div className="hidden md:flex items-center gap-3 text-[10px] font-medium text-muted-foreground bg-secondary/50 px-3 py-1.5 rounded-lg border border-border/50">
                 <span className="flex items-center gap-1"><Globe className="w-3 h-3 text-muted-foreground/70"/> 45 Fuentes</span>
                 <span className="w-px h-3 bg-border"></span>
                 <span className="flex items-center gap-1"><History className="w-3 h-3 text-muted-foreground/70"/> 1.2s</span>
              </div>
              
              <button onClick={() => router.push('/dashboard/search')} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-xs font-bold shadow-md shadow-primary/20 hover:bg-primary/90 transition-colors cursor-pointer">
                <Sparkles className="w-3.5 h-3.5" />
                Nuevo Análisis
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 py-8">
          <div
            className="absolute inset-x-0 top-0 z-0 h-[500px]"
            style={{
              backgroundImage: 'radial-gradient(circle at top, hsla(var(--primary), 0.1), transparent 50%)',
            }}
          />
          <div className="flex flex-col md:flex-row items-end justify-between mb-8 gap-4 relative z-10">
            <div>
              <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                Resultados del Análisis de Inteligencia
              </h2>
              <p className="text-muted-foreground text-sm mt-1 max-w-2xl">
                La IA ha filtrado 45 candidatos iniciales y ha seleccionado los <span className="font-bold text-primary bg-primary/10 px-1 rounded">2 Finalistas Estratégicos</span> con mayor probabilidad de conversión.
              </p>
            </div>
            
            <div className="flex gap-2">
               <button className="flex items-center gap-2 px-3 py-1.5 bg-card border border-border rounded-lg text-xs font-medium text-muted-foreground hover:border-border/80 shadow-sm">
                  <Filter className="w-3.5 h-3.5" /> Filtros
               </button>
               <button className="flex items-center gap-2 px-3 py-1.5 bg-card border border-border rounded-lg text-xs font-medium text-muted-foreground hover:border-border/80 shadow-sm">
                  <Layers className="w-3.5 h-3.5" /> Comparar
               </button>
            </div>
          </div>

          {/* EL DUELO */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start relative z-10">
            
            {/* VS Badge */}
            <div className="hidden md:flex absolute left-1/2 top-12 -translate-x-1/2 z-30 w-10 h-10 bg-card rounded-full items-center justify-center font-black text-muted-foreground/50 border-4 border-background shadow-lg text-xs animate-bounce">
              VS
            </div>

            {/* Leads */}
            <div className="animate-in slide-in-from-left-8 fade-in duration-700">
              <LeadComparisonCard lead={TOP_LEADS[0]} isWinner={true} />
            </div>

            <div className="animate-in slide-in-from-right-8 fade-in duration-700" style={{ animationDelay: '150ms' }}>
              <LeadComparisonCard lead={TOP_LEADS[1]} isWinner={false} />
            </div>

          </div>
          
          <div className="mt-12 text-center border-t border-border pt-8 relative z-10">
            <p className="text-xs text-muted-foreground mb-2">Datos verificados en tiempo real mediante cruce de fuentes públicas y privadas.</p>
            <button className="text-xs text-primary hover:text-primary/80 font-medium underline flex items-center justify-center gap-1 mx-auto transition-colors">
               <ShieldCheck className="w-3.5 h-3.5"/> Ver registro completo de auditoría y compliance
            </button>
          </div>

        </main>
      </div>
    </>
  );
}
```

