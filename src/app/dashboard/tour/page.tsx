
"use client";

import React from 'react';
import Link from 'next/link';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { LayoutGrid, Bot, Database, KanbanSquare, ArrowRight, Route, BrainCircuit, FileText, Sparkles, Goal } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const tourSteps = [
  {
    icon: LayoutGrid,
    title: "Paso 1: Centro de Mando (Tu Torre de Control)",
    description: "Tu vista principal para empezar el día. Aquí tienes un resumen de la actividad de un solo vistazo: tus KPIs más importantes, un mapa de calor con las zonas geográficas más activas y un acceso rápido a tus leads con mayor puntuación. Es el punto de partida perfecto para planificar tu estrategia.",
    href: "/dashboard"
  },
  {
    icon: Bot,
    title: "Paso 2: Explorador Inteligente (El Radar de Oportunidades)",
    description: "La joya de la corona. Describe el tipo de cliente que buscas en lenguaje natural (ej: 'empresas de cosmética vegana que exportan') y la IA se encargará del resto. El proceso es simple pero potente:",
    subSteps: [
        "1. **Búsqueda Real:** El sistema utiliza la API de Google Places para encontrar una lista de empresas que coinciden con tu descripción.",
        "2. **Micro-Análisis IA:** Para cada empresa, la IA visita su web y realiza un análisis ultrarrápido para asignarle un 'Score Preliminar'.",
        "3. **Filtro Inteligente:** Solo los candidatos que superan un umbral de calidad se te presentan, ahorrándote horas de trabajo manual."
    ],
    href: "/dashboard/search",
    isProspector: true,
  },
  {
    icon: Database,
    title: "Paso 3: Registros (Tu Base de Datos Inteligente)",
    description: "Aquí viven todos tus leads. Es tu base de datos central, donde puedes enriquecer, gestionar y eliminar leads para mantener tu información siempre limpia y relevante. Al hacer clic en 'Investigación Completa', desatas un análisis profundo que te da una ventaja competitiva única.",
    href: "/dashboard/registros"
  },
  {
    icon: KanbanSquare,
    title: "Paso 4: Pipeline (Tu Flujo de Ventas Visual)",
    description: "Visualiza y gestiona el progreso de tus leads a través de las diferentes etapas del ciclo de venta. Arrastra y suelta las tarjetas para actualizar su estado, y utiliza el panel de detalle para añadir notas de tus llamadas y planificar tu 'Próxima Acción'. Es tu CRM, simplificado y vitaminado.",
    href: "/dashboard/pipeline"
  }
];

const AiExplanation = () => (
    <div className="bg-secondary/50 border border-border rounded-xl p-6 mt-6">
        <div className="flex items-start gap-4">
            <div className="p-3 bg-primary/10 rounded-lg">
                <BrainCircuit className="w-8 h-8 text-primary" />
            </div>
            <div>
                <h3 className="text-xl font-bold text-foreground">El "Deep Dive" de la IA: ¿Cómo Funciona?</h3>
                <p className="text-muted-foreground mt-1">
                    La 'Investigación Completa' es un proceso orquestado donde la IA analiza más de **80 métricas**. Así es como lo hace:
                </p>
            </div>
        </div>
        <div className="mt-4 pl-4 space-y-4">
            <div className="flex items-start gap-3">
                <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-full bg-card shadow-sm border">
                    <FileText className="w-5 h-5 text-emerald-500" />
                </div>
                <div>
                    <h4 className="font-semibold text-foreground">1. Análisis sobre Datos Reales</h4>
                    <p className="text-sm text-muted-foreground">
                        La IA primero lee todo el contenido de la web del lead. Usa esta información real para analizar el modelo de negocio, la logística, las tecnologías que usan (`stack_ecommerce`) y las señales de internacionalización.
                    </p>
                </div>
            </div>
            <div className="flex items-start gap-3">
                <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-full bg-card shadow-sm border">
                    <Sparkles className="w-5 h-5 text-amber-500" />
                </div>
                <div>
                    <h4 className="font-semibold text-foreground">2. Simulación Inteligente</h4>
                    <p className="text-sm text-muted-foreground">
                        Para las <Badge variant="outline" className="text-amber-600 border-amber-500/50">Métricas Financieras y de Riesgo</Badge>, la IA actúa como un analista experto. Como no puede ver sus cuentas, **simula las cifras** (facturación, beneficio, riesgo crediticio) basándose en el sector, el tamaño aparente y el contexto. Es una estimación educada, no un dato real.
                    </p>
                </div>
            </div>
             <div className="flex items-start gap-3">
                <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-full bg-card shadow-sm border">
                    <Goal className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                    <h4 className="font-semibold text-foreground">3. Score Definitivo y Desglose</h4>
                    <p className="text-sm text-muted-foreground">
                        Finalmente, el modelo `gemini-2.5-pro` pondera todas las métricas (reales, analizadas y simuladas) para calcular el **Score Final**. En la ficha del lead, verás un desglose (`Score Breakdown`) donde la propia IA te explica qué factores tuvieron más peso en su decisión.
                    </p>
                </div>
            </div>
        </div>
    </div>
);


export default function TourPage() {
  return (
    <div className="max-w-4xl mx-auto py-8 px-4 animate-in fade-in duration-500">
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-3 mb-4">
            <Route className="w-12 h-12 text-primary" />
            <h1 className="text-4xl md:text-5xl font-bold text-foreground tracking-tight">Guía Rápida de Hive50</h1>
        </div>
        <p className="text-muted-foreground text-lg mt-2 max-w-3xl mx-auto">
          Bienvenido a tu copiloto de ventas. Este no es solo un CRM, es un sistema que investiga, analiza y prioriza oportunidades para ti. Sigue estos pasos para dominarlo.
        </p>
      </div>

      <Accordion type="single" collapsible className="w-full space-y-6" defaultValue="item-0">
        {tourSteps.map((step, index) => (
          <AccordionItem key={index} value={`item-${index}`} className="bg-card border border-border rounded-2xl shadow-lg shadow-black/5 transition-all duration-300 hover:border-primary/30 hover:shadow-primary/10 overflow-hidden">
            <AccordionTrigger className="p-6 text-lg font-semibold hover:no-underline text-foreground">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 rounded-lg">
                    <step.icon className="w-6 h-6 text-primary" />
                </div>
                <span>{step.title}</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-6 pb-6">
              <div className="pl-14 border-l-2 border-primary/20 ml-5 space-y-4">
                <p className="text-muted-foreground pl-6">{step.description}</p>
                
                {step.subSteps && (
                    <div className="pl-6 space-y-2">
                        {step.subSteps.map((sub, i) => (
                             <p key={i} className="text-sm text-muted-foreground">{sub}</p>
                        ))}
                    </div>
                )}
                
                {step.isProspector && (
                    <div className="pl-6">
                        <Link href="/dashboard/prospector-explanation" passHref>
                           <Button variant="link" className="px-0 text-primary">
                                Ver el proceso técnico en detalle
                                <ArrowRight className="w-4 h-4 ml-2" />
                           </Button>
                        </Link>
                    </div>
                )}

                {/* Explanation Component for Step 3 */}
                {step.title.includes("Registros") && <AiExplanation />}

                <Link href={step.href} passHref>
                  <Button variant="outline" className="ml-6 border-primary/50 text-primary hover:bg-primary/10 hover:text-primary">
                    Ir a la sección <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

       <div className="text-center mt-12">
            <p className="text-lg font-semibold text-foreground">¡Ya estás listo para empezar!</p>
            <p className="text-muted-foreground mt-1">Ahora tienes todo el poder de la IA para encontrar y gestionar tus próximos clientes.</p>
            <Link href="/dashboard" passHref>
                <Button className="mt-4">
                    Volver al Centro de Mando
                </Button>
            </Link>
       </div>
    </div>
  );
}
