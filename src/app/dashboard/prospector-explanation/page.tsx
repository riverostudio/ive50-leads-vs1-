
"use client";

import { BrainCircuit, CheckCircle, Cpu, Filter, Search, Sparkles } from "lucide-react";
import Link from 'next/link';

export default function ProspectorExplanationPage() {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4 animate-in fade-in duration-500">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-3 mb-4">
              <BrainCircuit className="w-12 h-12 text-primary" />
              <h1 className="text-4xl md:text-5xl font-bold text-foreground tracking-tight">Funcionamiento del Explorador</h1>
          </div>
          <p className="text-muted-foreground text-lg mt-2 max-w-3xl mx-auto">
            Un análisis técnico, fase por fase, de cómo el Explorador Inteligente encuentra y califica oportunidades para ti, con un ejemplo práctico.
          </p>
        </div>

        <div className="space-y-12">
            
            <div className="relative">
                <div className="absolute top-0 left-8 w-px h-full bg-border -z-10"></div>
                <div className="flex items-start gap-6">
                    <div className="sticky top-28 z-20 flex-shrink-0 size-16 rounded-full bg-card border shadow-sm flex items-center justify-center">
                        <Search className="size-8 text-primary"/>
                    </div>
                    <div className="flex-1 pt-2">
                        <h2 className="text-2xl font-bold text-foreground">Fase 1: Descubrimiento</h2>
                        <p className="text-sm font-semibold text-muted-foreground mt-1">Duración: 2-5 segundos</p>
                        <div className="mt-4 space-y-3 text-foreground/90">
                            <p>El objetivo de esta fase es encontrar una lista inicial de candidatos en bruto. Usamos tu descripción en lenguaje natural para consultar la API de Google Places, la base de datos de negocios más grande del mundo.</p>
                            <div className="bg-card border rounded-lg p-4">
                                <h4 className="font-semibold flex items-center gap-2"><Cpu className="size-4 text-primary"/> Proceso Técnico</h4>
                                <ol className="list-decimal list-inside mt-2 text-sm space-y-1 text-muted-foreground">
                                    <li><span className="font-semibold text-foreground/80">Optimización de Búsqueda:</span> Tu frase se enriquece con términos clave (ej: "tienda online", "fabricante") y se excluyen otros (ej: "consultoría").</li>
                                    <li><span className="font-semibold text-foreground/80">Llamada a la API de Google:</span> Se pide un máximo de 15 empresas que coincidan con la búsqueda optimizada en la región seleccionada.</li>
                                    <li><span className="font-semibold text-foreground/80">Filtrado Básico:</span> Se descartan automáticamente resultados cuya web es un perfil de red social (Instagram, Facebook, etc.).</li>
                                </ol>
                            </div>
                            <div className="bg-card border rounded-lg p-4">
                                <h4 className="font-semibold">Ejemplo Práctico</h4>
                                <p className="text-sm mt-2">Si buscas <code className="bg-secondary px-1 py-0.5 rounded-sm font-mono text-primary">"Fabricantes de calzado de piel en Madrid"</code>, el sistema encuentra 15 candidatos, entre ellos una empresa llamada <strong className="text-foreground">"Zapatería Veloz"</strong>.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="relative">
                <div className="absolute top-0 left-8 w-px h-full bg-border -z-10"></div>
                <div className="flex items-start gap-6">
                    <div className="sticky top-28 z-20 flex-shrink-0 size-16 rounded-full bg-card border shadow-sm flex items-center justify-center">
                        <Filter className="size-8 text-primary"/>
                    </div>
                    <div className="flex-1 pt-2">
                        <h2 className="text-2xl font-bold text-foreground">Fase 2: Filtrado y Micro-Análisis</h2>
                        <p className="text-sm font-semibold text-muted-foreground mt-1">Duración: 2-4 minutos (la más larga)</p>
                        <div className="mt-4 space-y-3 text-foreground/90">
                            <p>Aquí ocurre la verdadera inteligencia. El sistema analiza cada uno de los 15 candidatos, uno por uno, para decidir si merecen tu atención.</p>
                             <div className="bg-card border rounded-lg p-4">
                                <h4 className="font-semibold flex items-center gap-2"><Cpu className="size-4 text-primary"/> Proceso Técnico</h4>
                                <ol className="list-decimal list-inside mt-2 text-sm space-y-1 text-muted-foreground">
                                    <li><span className="font-semibold text-foreground/80">Filtros de Descarte Rápido:</span> Se aplican reglas lógicas para eliminar candidatos irrelevantes (ej: si el nombre incluye "Ayuntamiento", se descarta).</li>
                                    <li><span className="font-semibold text-foreground/80">Análisis Web (Scraping):</span> El sistema visita la web del candidato, descarga el texto de la página principal, de "Envíos" y de "Contacto".</li>
                                    <li><span className="font-semibold text-foreground/80">Análisis con IA (Gemini 2.5 Pro):</span> Se envía todo el texto a la IA con órdenes de rellenar un formulario JSON, determinando señales clave como si hay envíos internacionales, si el producto es apto para paquetería, el volumen estimado y una justificación de por qué es un buen lead.</li>
                                    <li><span className="font-semibold text-foreground/80">Cálculo de Score Preliminar:</span> Un algoritmo interno suma puntos basado en las respuestas de la IA (+30 por señal internacional, +20 por ser apto para paquetería, etc.).</li>
                                    <li><span className="font-semibold text-foreground/80">Veredicto y Resiliencia:</span> Si un candidato obtiene más de 65 puntos, es "Cualificado". Si su web está caída, se marca como "Descartado" y el proceso continúa con el siguiente, sin detenerse.</li>
                                </ol>
                            </div>
                            <div className="bg-card border rounded-lg p-4">
                                <h4 className="font-semibold">Ejemplo Práctico</h4>
                                <p className="text-sm mt-2">La IA analiza `zapateriaveloz.com`, detecta envíos internacionales y un modelo de distribución. Le asigna un score de <strong className="text-foreground">85</strong> y lo clasifica como <strong className="text-emerald-500">"Cualificado"</strong>. Su justificación es: <em className="text-muted-foreground">"Fabricante de calzado con distribución, indicativo de operaciones logísticas B2B."</em></p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="relative">
                <div className="flex items-start gap-6">
                    <div className="sticky top-28 z-20 flex-shrink-0 size-16 rounded-full bg-card border shadow-sm flex items-center justify-center">
                        <Sparkles className="size-8 text-primary"/>
                    </div>
                    <div className="flex-1 pt-2">
                        <h2 className="text-2xl font-bold text-foreground">Fase 3: Búsqueda Evolutiva</h2>
                         <p className="text-sm font-semibold text-muted-foreground mt-1">(Opcional, al pulsar "Prospectar Más")</p>
                        <div className="mt-4 space-y-3 text-foreground/90">
                           <p>Esta fase convierte un simple botón en un ciclo de aprendizaje continuo, refinando la búsqueda en cada iteración.</p>
                             <div className="bg-card border rounded-lg p-4">
                                <h4 className="font-semibold flex items-center gap-2"><Cpu className="size-4 text-primary"/> Proceso Técnico</h4>
                                <ol className="list-decimal list-inside mt-2 text-sm space-y-1 text-muted-foreground">
                                    <li><span className="font-semibold text-foreground/80">Análisis de Resultados:</span> El sistema identifica los candidatos que has considerado buenos y los que has descartado.</li>
                                    <li><span className="font-semibold text-foreground/80">Llamada de Refinamiento a la IA:</span> Se pide a Gemini que genere una nueva consulta de búsqueda, más específica, que se parezca a los buenos ejemplos y evite los malos.</li>
                                    <li><span className="font-semibold text-foreground/80">Reinicio del Ciclo:</span> El sistema vuelve a la Fase 1, pero usando esta nueva consulta evolucionada y mucho más inteligente.</li>
                                </ol>
                            </div>
                            <div className="bg-card border rounded-lg p-4">
                                <h4 className="font-semibold">Ejemplo Práctico</h4>
                                <p className="text-sm mt-2">La IA ve que "Zapatería Veloz" fue un buen resultado, pero "Reparación de Calzado Manolo" fue descartado. Genera una nueva búsqueda: <code className="bg-secondary px-1 py-0.5 rounded-sm font-mono text-primary">"fabricantes de calzado" OR "mayorista de zapatos" -reparación</code>. La siguiente tanda de candidatos será de mayor calidad.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div className="mt-16 text-center">
             <Link href="/dashboard/search">
                <Button>
                    <CheckCircle className="mr-2 size-4" />
                    ¡Entendido, a prospectar!
                </Button>
            </Link>
        </div>

      </div>
    );
  }
