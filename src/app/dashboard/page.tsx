
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { LEADS } from '@/lib/data';
import { MapPin, Target, Phone, ArrowRight, Bot, Database, TrendingUp, ChevronRight, Zap, Gauge, Brain, GitBranch, Globe, ShoppingCart, Building, Package } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const AnimatedCounter = ({ to }: { to: number }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (count === to) return;
    const duration = 1000; // ms
    const frameRate = 60; // fps
    const totalFrames = duration / (1000 / frameRate);
    const increment = to / totalFrames;

    let currentFrame = 0;
    const counter = setInterval(() => {
      currentFrame++;
      const newCount = Math.min(to, Math.round(currentFrame * increment));
      setCount(newCount);
      
      if (newCount >= to) {
        setCount(to);
        clearInterval(counter);
      }
    }, 1000 / frameRate);

    return () => clearInterval(counter);
  }, [to]);

  return <span>{Math.floor(count)}</span>;
}


const KpiCard = ({ title, value, icon: Icon, color, change }: { title: string, value: number, icon: React.ElementType, color: string, change: string }) => {
  const colors: Record<string, string> = {
    verde: "from-emerald-500 to-green-500",
    azul: "from-blue-500 to-cyan-400",
    morado: "from-purple-500 to-indigo-500",
  }
  
  return (
    <div className={cn("relative p-6 rounded-2xl bg-card border border-border shadow-lg shadow-black/5 overflow-hidden", color)}>
      <div className="absolute top-0 right-0 h-24 w-24 bg-white/10 rounded-bl-full"></div>
      <div className="relative z-10">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-4xl font-bold text-foreground">
              <AnimatedCounter to={value} />
            </p>
          </div>
          <div className={cn("p-3 rounded-xl", `bg-${color}/10`)}>
            <Icon className={cn("w-6 h-6", `text-${color}`)} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
          <TrendingUp className="w-4 h-4 text-emerald-500" />
          <span>{change} esta semana</span>
        </div>
      </div>
    </div>
  )
}

const RadarMap = () => {
    const zones = [
        { name: "Corredor del Henares", position: "top-1/4 left-3/4", potentials: 12, topSector: "Logística" },
        { name: "Zona Sur", position: "top-3/4 left-1/2", potentials: 25, topSector: "Industrial" },
        { name: "Norte", position: "top-1/4 left-1/4", potentials: 8, topSector: "Tecnología" },
        { name: "Centro", position: "top-1/2 left-1/2", potentials: 15, topSector: "Retail" },
    ];
    const [filter, setFilter] = useState("Todas");

    return (
        <div className="bg-card border border-border rounded-2xl p-6 h-full flex flex-col">
            <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-lg">Radar Madrid</h3>
                <div className="flex items-center gap-1 bg-secondary p-1 rounded-lg">
                    {["Todas", "Potenciales", "Nuevas"].map(f => (
                        <button key={f} onClick={() => setFilter(f)} className={cn("px-3 py-1 text-xs font-medium rounded-md transition-colors", filter === f ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}>
                            {f}
                        </button>
                    ))}
                </div>
            </div>
            <div className="flex-1 relative bg-secondary/50 rounded-lg overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_50%,rgba(0,0,0,0)_0%,rgba(0,0,0,0.05)_100%)]"></div>
                {zones.map(zone => (
                    <div key={zone.name} className={cn("absolute -translate-x-1/2 -translate-y-1/2 group", zone.position)}>
                        <span className="relative flex h-4 w-4">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-background"></span>
                        </span>
                        <div className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 w-max bg-card border shadow-xl p-3 rounded-lg text-xs opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-20">
                            <p className="font-bold text-foreground">{zone.name}</p>
                            <p className="text-muted-foreground">{zone.potentials} Potenciales</p>
                            <p className="text-muted-foreground">Sector Top: {zone.topSector}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const ScoreExplanationCard = () => (
    <div className="bg-card border rounded-2xl p-6 transition-all duration-300 hover:border-emerald-500/50 hover:shadow-2xl hover:shadow-emerald-500/10">
      <div className="flex items-start gap-4">
        <div className="p-3 bg-emerald-500/10 rounded-lg">
          <Gauge className="w-6 h-6 text-emerald-500" />
        </div>
        <div>
          <h3 className="font-bold text-foreground text-lg">Potenciador de Leads: ¿Cómo funciona el Score?</h3>
          <p className="text-sm text-muted-foreground mt-1">El score de 0 a 100 es una probabilidad estimada de que la empresa envíe +50 paquetes internacionales al día. La IA lo calcula analizando y ponderando cientos de señales digitales:</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 mt-4 pl-14">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-secondary rounded-md"><Bot className="w-5 h-5 text-primary"/></div>
          <div>
            <h4 className="font-semibold text-foreground">Señales de Volumen (≈40%)</h4>
            <p className="text-xs text-muted-foreground">Un Shopify Plus suma más que un WooCommerce. Ofertas de "Warehouse Manager" son un indicador potente.</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <div className="p-2 bg-secondary rounded-md"><Globe className="w-5 h-5 text-primary"/></div>
          <div>
            <h4 className="font-semibold text-foreground">Señales de Internacionalización (≈30%)</h4>
            <p className="text-xs text-muted-foreground">Múltiples idiomas, políticas de envío a otros países, presencia en ferias internacionales.</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <div className="p-2 bg-secondary rounded-md"><GitBranch className="w-5 h-5 text-primary"/></div>
          <div>
            <h4 className="font-semibold text-foreground">Fit con Paquetería (≈20%)</h4>
            <p className="text-xs text-muted-foreground">La cosmética o moda encajan mejor que la maquinaria pesada. Un modelo D2C tiene más frecuencia.</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <div className="p-2 bg-secondary rounded-md"><TrendingUp className="w-5 h-5 text-primary"/></div>
          <div>
            <h4 className="font-semibold text-foreground">Calidad de Datos (≈10%)</h4>
            <p className="text-xs text-muted-foreground">Señales más recientes y consistentes tienen más peso para asegurar la relevancia.</p>
          </div>
        </div>
      </div>
    </div>
  );


export default function DashboardPage() {
    const kpis = {
        total: LEADS.length,
        potenciales: LEADS.filter(l => l.score >= 80).length,
        pendientes: LEADS.filter(l => l.score >= 80 && (l.etapa === "Nuevo" || l.etapa === "Investigando")).length
    }

    const top5Leads = useMemo(() => [...LEADS].sort((a, b) => b.score - a.score).slice(0, 5), []);

  return (
    <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <KpiCard title="Total Empresas" value={kpis.total} icon={Database} color="azul" change="+25" />
            <KpiCard title="Potenciales (≥80)" value={kpis.potenciales} icon={Target} color="verde" change="+8" />
            <KpiCard title="Pendientes de Llamar" value={kpis.pendientes} icon={Phone} color="morado" change="-2" />
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[400px]">
            <div className="lg:col-span-2">
                <RadarMap />
            </div>
            <div className="flex flex-col gap-6">
                <div className="bg-card border border-border rounded-2xl p-6 flex flex-col h-full">
                    <h3 className="font-semibold text-lg mb-4">Enfoque de Hoy (Top 5)</h3>
                    <div className="space-y-3 flex-1 overflow-y-auto custom-scrollbar pr-2">
                        {top5Leads.map(lead => {
                            const scoreColor = lead.score >= 90 ? 'emerald' : lead.score >= 80 ? 'amber' : 'zinc';
                            return (
                                <Link key={lead.id} href={`/dashboard/registros?id=${lead.id}`} className="block group">
                                    <div className={cn(
                                        "p-4 rounded-xl border-l-4 transition-all duration-300",
                                        `border-${scoreColor}-500`,
                                        `bg-${scoreColor}-500/5 hover:bg-${scoreColor}-500/10`,
                                        `hover:shadow-lg hover:shadow-${scoreColor}-500/10`
                                    )}>
                                        <div className="flex justify-between items-start">
                                            <p className="font-bold text-base text-foreground">{lead.empresa}</p>
                                            <span className={cn("font-bold text-lg", `text-${scoreColor}-500`)}>{lead.score}</span>
                                        </div>
                                        <p className="text-xs text-muted-foreground mt-1 italic">"{lead.decision?.razon}"</p>
                                        <div className="flex items-center gap-4 text-xs mt-3 text-muted-foreground">
                                            <div className="flex items-center gap-1.5" title="Zona">
                                                <MapPin className="w-3 h-3" />
                                                <span>{lead.zona}</span>
                                            </div>
                                            <div className="flex items-center gap-1.5" title="Internacional">
                                                <Globe className="w-3 h-3 text-sky-500" />
                                                <span>{lead.icpFit.internacional ? 'Sí' : 'No'}</span>
                                            </div>
                                            <div className="flex items-center gap-1.5" title="Tipo Cliente">
                                                {lead.logistica.tipo_cliente === 'B2B' ? <Building className="w-3 h-3 text-purple-500"/> : <ShoppingCart className="w-3 h-3 text-emerald-500" />}
                                                <span>{lead.logistica.tipo_cliente}</span>
                                            </div>
                                        </div>
                                        <div className="flex justify-end mt-2">
                                            <Button size="sm" variant="ghost" className="h-auto px-2 py-1 text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                                                Ver Ficha <ChevronRight className="w-4 h-4 ml-1" />
                                            </Button>
                                        </div>
                                    </div>
                                </Link>
                            )
                        })}
                    </div>
                </div>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Link href="/dashboard/search" className="block group">
                <div className="bg-card border rounded-2xl p-6 transition-all duration-300 hover:border-emerald-500/50 hover:shadow-2xl hover:shadow-emerald-500/10">
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-emerald-500/10 rounded-lg"><Bot className="w-6 h-6 text-emerald-500"/></div>
                            <div>
                                <h3 className="font-bold text-foreground text-lg">Buscador IA</h3>
                                <p className="text-sm text-muted-foreground">Encuentra nuevos leads con IA</p>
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
                            <div className="p-3 bg-emerald-500/10 rounded-lg"><Database className="w-6 h-6 text-emerald-500"/></div>
                            <div>
                                <h3 className="font-bold text-foreground text-lg">Registros de Empresas</h3>
                                <p className="text-sm text-muted-foreground">Analiza y califica tu base de datos</p>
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

    

    