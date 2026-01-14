
'use client';

import React, { Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSearch } from '@/hooks/use-search-store';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import type { Lead, Fuente } from '@/lib/types';
import { 
    ArrowLeft, CheckCircle, Info, XCircle, ShieldCheck, Target, 
    FileText, Link as LinkIcon, BarChart, Users, DollarSign, TrendingUp, Clock, Scale, Handshake
} from 'lucide-react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend, Tooltip as RechartsTooltip, PieChart, Pie, Cell } from 'recharts';
import { LEADS_DEMO_RESULTS } from '@/lib/data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { collection } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const GaugeChart = ({ score }: { score: number }) => {
    const scoreColor = score >= 90 ? '#10B981' : score >= 75 ? '#F59E0B' : '#EF4444';
    const data = [{ name: 'Score', value: score }];

    return (
        <div className="relative w-40 h-20">
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                        data={[{ value: 100 }]}
                        dataKey="value"
                        cx="50%"
                        cy="100%"
                        startAngle={180}
                        endAngle={0}
                        innerRadius="70%"
                        outerRadius="100%"
                        fill="#e5e7eb"
                        stroke="none"
                    />
                    <Pie
                        data={data}
                        dataKey="value"
                        cx="50%"
                        cy="100%"
                        startAngle={180}
                        endAngle={180 - (score / 100) * 180}
                        innerRadius="70%"
                        outerRadius="100%"
                        fill={scoreColor}
                        stroke="none"
                        cornerRadius={5}
                    />
                </PieChart>
            </ResponsiveContainer>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-center">
                <span className="text-3xl font-bold" style={{ color: scoreColor }}>{score}</span>
                <p className="text-xs text-muted-foreground font-semibold">SCORE</p>
            </div>
        </div>
    );
};

const IcpRadarChart = ({ lead }: { lead: Lead }) => {
    const data = [
      { subject: 'Ubicación', value: lead.icpFit.madrid_operativo === true ? 100 : 10, fullMark: 100 },
      { subject: 'Internacional', value: lead.icpFit.internacional === true ? 100 : 10, fullMark: 100 },
      { subject: 'Formato Parcel', value: lead.icpFit.parcel_fit === true ? 100 : 10, fullMark: 100 },
      { subject: 'Volumen >50', value: lead.icpFit.volumen_estimado === true ? 100 : 10, fullMark: 100 },
    ];

    return (
        <ResponsiveContainer width="100%" height={200}>
            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
                <defs>
                    <linearGradient id="radarGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.2}/>
                    </linearGradient>
                </defs>
                <PolarGrid stroke="hsl(var(--border))" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name={lead.empresa} dataKey="value" stroke="hsl(var(--primary))" fill="url(#radarGradient)" fillOpacity={0.6} />
                 <RechartsTooltip contentStyle={{
                    background: 'hsl(var(--card))',
                    borderColor: 'hsl(var(--border))',
                    borderRadius: 'var(--radius)',
                    fontSize: '12px'
                }} />
            </RadarChart>
        </ResponsiveContainer>
    );
};


const MetricItem = ({ icon: Icon, label, value, tooltip, unit, isCurrency }: { icon: React.ElementType, label: string, value: string | number | undefined, tooltip: string, unit?: string, isCurrency?: boolean }) => {
    if (value === undefined || value === null) return null;
    
    const formattedValue = typeof value === 'number' && isCurrency 
        ? new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value)
        : value;

    return (
        <TooltipProvider delayDuration={100}>
            <Tooltip>
                <TooltipTrigger asChild>
                    <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50">
                        <div className="p-2 bg-secondary rounded-md">
                            <Icon className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                            <p className="text-xs text-muted-foreground">{label}</p>
                            <p className="font-bold text-base text-foreground">{formattedValue} {unit}</p>
                        </div>
                    </div>
                </TooltipTrigger>
                <TooltipContent side="top" align="start">
                    <p>{tooltip}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    )
};


const LeadResultCard = ({ lead }: { lead: Lead }) => {
    const firestore = useFirestore();
    const { toast } = useToast();
    const router = useRouter();

    const handleSaveLead = () => {
        if (!firestore) {
            toast({
                title: "Error",
                description: "La base de datos no está disponible. Inténtalo de nuevo.",
                variant: "destructive"
            });
            return;
        }

        const leadsCollection = collection(firestore, 'leads');
        addDocumentNonBlocking(leadsCollection, lead);
        
        toast({
            title: "Lead Guardado",
            description: `${lead.empresa} ha sido añadido a tus registros.`,
        });

        router.push(`/dashboard/registros?id=${lead.id}`);
    }


    const icpFitData = [
        { label: "Operativo en Madrid", value: lead.icpFit.madrid_operativo },
        { label: "Envía Internacional", value: lead.icpFit.internacional },
        { label: "Producto tipo Paquete", value: lead.icpFit.parcel_fit },
        { label: "Volumen > 50/día", value: lead.icpFit.volumen_estimado },
        { label: "Exclusiones", value: !lead.icpFit.exclusiones_detectadas },
    ]

    return (
        <Card className="flex flex-col h-full shadow-lg hover:shadow-2xl hover:border-primary/30 transition-all duration-300">
            <CardHeader className="text-center items-center space-y-4 pt-6">
                <GaugeChart score={lead.score} />
                <div className='w-full'>
                    <CardTitle className="text-2xl">{lead.empresa}</CardTitle>
                    <a href={lead.web} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline flex items-center justify-center gap-1">
                        {lead.web} <LinkIcon className="w-3 h-3" />
                    </a>
                </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-between space-y-4">
                <Tabs defaultValue="resumen" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="resumen">Resumen IA</TabsTrigger>
                        <TabsTrigger value="metricas">Métricas</TabsTrigger>
                    </TabsList>
                    <TabsContent value="resumen" className="mt-4 text-sm space-y-4">
                        <div className="p-3 bg-secondary rounded-lg border">
                           <h4 className="font-semibold mb-1 flex items-center gap-2"><Target className="w-4 h-4 text-emerald-500" /> ¿Por qué es un buen lead?</h4>
                           <p className="text-muted-foreground">{lead.decision.razon}</p>
                        </div>
                         <div className="p-3 bg-secondary rounded-lg border">
                           <h4 className="font-semibold mb-1 flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-amber-500" /> Posibles Riesgos</h4>
                           <p className="text-muted-foreground">{lead.resumen.riesgos}</p>
                        </div>
                    </TabsContent>
                    <TabsContent value="metricas" className="mt-4">
                         <Accordion type="single" collapsible className="w-full" defaultValue='icp'>
                            <AccordionItem value="icp">
                                <AccordionTrigger className='font-semibold'>Análisis ICP</AccordionTrigger>
                                <AccordionContent className='pt-2'>
                                    <IcpRadarChart lead={lead} />
                                </AccordionContent>
                            </AccordionItem>
                             <AccordionItem value="financieras">
                                <AccordionTrigger className='font-semibold'>Financieras y Riesgo</AccordionTrigger>
                                <AccordionContent className='space-y-2 pt-4'>
                                    <MetricItem icon={DollarSign} label="Facturación Anual" value={lead.metricasFinancieras?.facturacionAnual} tooltip="Ingresos brutos anuales declarados por la empresa." isCurrency />
                                    <MetricItem icon={TrendingUp} label="Crecimiento Ventas" value={lead.metricasFinancieras?.crecimientoVentas} unit="%" tooltip="Variación porcentual de las ventas respecto al año anterior." />
                                    <MetricItem icon={Scale} label="Límite de Crédito" value={lead.metricasRiesgo?.limiteCreditoRecomendado} tooltip="Cantidad máxima de crédito recomendada para esta empresa." isCurrency/>
                                    <MetricItem icon={Clock} label="Retraso Medio de Pago" value={lead.metricasRiesgo?.paydex} unit="días" tooltip="Media de días que tarda la empresa en pagar sus facturas." />
                                </AccordionContent>
                            </AccordionItem>
                            <AccordionItem value="fuentes" className='border-b-0'>
                                <AccordionTrigger className='font-semibold'>Fuentes y Evidencias</AccordionTrigger>
                                <AccordionContent className='text-xs space-y-2 pt-4'>
                                   <p className='text-muted-foreground'>La IA ha usado estas fuentes para su análisis:</p>
                                   <ul className="list-disc pl-4 space-y-1">
                                        {lead.fuentes?.map((fuente, i) => (
                                            <li key={i}>
                                                <a href={fuente.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                                    {fuente.nombre}: <span className="text-muted-foreground italic">"{fuente.dato}"</span>
                                                </a>
                                            </li>
                                        ))}
                                   </ul>
                                </AccordionContent>
                            </AccordionItem>
                        </Accordion>
                    </TabsContent>
                </Tabs>
                <div className="!mt-auto pt-4">
                    <Button className="w-full" onClick={handleSaveLead}>
                        <Handshake className="mr-2" /> Guardar y Contactar
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
};

function SearchResultsContent() {
  const router = useRouter();
  const { searchQuery, searchResult, searchError } = useSearch();

  // FOR DEMO: Use mock data if searchResult is null
  const finalResult = searchResult || { leads: LEADS_DEMO_RESULTS };

  if (searchError) {
    return <div className="text-center p-8">Error en la búsqueda: {searchError}</div>;
  }

  if (!finalResult || finalResult.leads.length === 0) {
    return (
        <div className="w-full h-full flex flex-col items-center justify-center text-center p-4">
             <Info className="w-12 h-12 text-amber-500 mb-4" />
             <h2 className="text-xl font-bold">No se encontraron resultados</h2>
             <p className="text-muted-foreground">La IA no encontró empresas para la búsqueda: "{searchQuery || '...'}"</p>
             <Button onClick={() => router.push('/dashboard/search')} className="mt-6">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Volver al Buscador
             </Button>
        </div>
    )
  }

  return (
    <div className="min-h-screen w-full relative bg-background p-4 sm:p-6 lg:p-8">
      {/* Soft Yellow Glow */}
      <div
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: 'radial-gradient(circle at center, #FFF991 0%, transparent 70%)',
          opacity: 0.15,
          mixBlendMode: "multiply",
        }}
      />
      <div className="relative z-10 space-y-6 animate-in fade-in duration-500">
        <div className='flex items-center justify-between flex-wrap gap-4'>
          <div>
              <h1 className="text-3xl font-bold tracking-tight">Análisis de Potencial</h1>
              <p className="text-muted-foreground">Resultados para: <span className="font-semibold text-primary">"{searchQuery || 'Cosmética vegana que exporte'}"</span></p>
          </div>
          <Button variant="outline" onClick={() => router.push('/dashboard/search')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Nueva Búsqueda
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 xl:gap-8 items-start">
          {finalResult.leads.map((lead, index) => (
            <div key={lead.id} className={cn(
                "flex flex-col",
                index === 0 ? "lg:col-span-1" : "lg:col-span-1"
            )}>
                <div className={cn(
                    "text-center mb-2 font-bold uppercase tracking-wider text-sm",
                    index === 0 ? "text-emerald-500" : "text-amber-500"
                )}>
                    {index === 0 ? "🏆 Candidato Principal" : "🥈 Contendiente"}
                </div>
                <LeadResultCard lead={lead} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SearchResultsPage() {
    return (
        <Suspense fallback={<div>Cargando...</div>}>
            <SearchResultsContent />
        </Suspense>
    )
}

    