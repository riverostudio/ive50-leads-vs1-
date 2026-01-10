
"use client";

import React from 'react';
import Link from 'next/link';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { LayoutGrid, Bot, Database, KanbanSquare, ArrowRight, Route } from 'lucide-react';

const tourSteps = [
  {
    icon: LayoutGrid,
    title: "Paso 1: Centro de Mando",
    description: "Tu vista principal. Aquí tienes un resumen de la actividad: KPIs clave, un mapa con las zonas más activas y un acceso rápido a tus leads más importantes. Es el punto de partida perfecto para tu día.",
    href: "/dashboard"
  },
  {
    icon: Bot,
    title: "Paso 2: Buscador IA",
    description: "La joya de la corona. Describe el tipo de cliente que buscas (ej: 'empresas de cosmética que exportan a Francia') y la IA escaneará la web en tiempo real para encontrar oportunidades que cumplan tus criterios. ¡Prospectar nunca fue tan fácil!",
    href: "/dashboard/search"
  },
  {
    icon: Database,
    title: "Paso 3: Registros",
    description: "Aquí se almacenan todos tus leads, tanto los que encuentras con la IA como los que importas. Puedes filtrar, ordenar y analizar cada empresa en detalle gracias al análisis profundo de la IA.",
    href: "/dashboard/registros"
  },
  {
    icon: KanbanSquare,
    title: "Paso 4: Pipeline de Ventas",
    description: "Visualiza y gestiona el progreso de tus leads a través de las diferentes etapas del ciclo de venta. Arrastra y suelta las tarjetas para actualizar su estado y mantén tu flujo de trabajo organizado.",
    href: "/dashboard/pipeline"
  }
];

export default function TourPage() {
  return (
    <div className="max-w-4xl mx-auto py-8 px-4 animate-in fade-in duration-500">
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-3 mb-4">
            <Route className="w-12 h-12 text-primary" />
            <h1 className="text-4xl md:text-5xl font-bold text-foreground tracking-tight">Tour de la Aplicación</h1>
        </div>
        <p className="text-muted-foreground text-lg mt-2 max-w-2xl mx-auto">
          Bienvenido a Hive50. Sigue estos pasos para entender cómo sacar el máximo partido a tu sistema de inteligencia comercial.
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
              <div className="pl-14 border-l-2 border-primary/20 ml-5">
                <p className="text-muted-foreground pl-6 pb-4">{step.description}</p>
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
            <p className="text-lg font-semibold text-foreground">¡Ya estás listo!</p>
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
