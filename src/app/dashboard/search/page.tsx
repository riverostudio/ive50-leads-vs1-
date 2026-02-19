'use client';

import React, { useState, useMemo, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Bot, Zap, Sparkles, ChevronRight, Save, CheckCircle, FileText,
    XCircle, Search as SearchIcon, Info, Phone, Star, Package,
    Building, AlertTriangle, Check, X, Globe, Database, Users,
    BarChart, Loader2, MapPin, User, Link as LinkIcon, Mail, Filter,
    Brain, Radar, Shield, Target, Rocket, MessageSquare, TrendingUp,
    Eye, Network, Crosshair,
} from 'lucide-react';
import { useProspectEngine } from '@/hooks/use-prospect-engine';
import type { EnrichedCandidate, PhaseStatus, ICPScore, Lead, ContactInfo, CNAEClassification, CompetitiveIntel, OutreachBrief, Etapa } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { SearchBar } from '@/components/ui/search-bar';
import { SearchBackground } from '@/components/ui/search-background';
import { useFirestore } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { geocodeAddress } from '../actions';

// ─── Header ──────────────────────────────────────────────────────

const Header = () => (
    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="text-center mb-8">
        <div className="max-w-lg mx-auto text-center p-2 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-700 mb-8">
            <p><span className="font-bold">v2.0</span> Motor de prospección con 8 fases de IA, scoring multidimensional y outreach automático.</p>
        </div>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tighter text-foreground">Explorador Inteligente</h1>
        <p className='mt-2 text-muted-foreground max-w-xl mx-auto'>Describe el perfil de cliente ideal y la IA prospectará, analizará, puntuará y preparará el contacto.</p>
    </motion.div>
);

// ─── Pipeline Progress ────────────────────────────────────────────
const PHASE_ICONS: Record<number, React.ElementType> = {
  1: Brain, 2: Crosshair, 3: Radar, 4: Shield,
  5: Eye,   6: Target,    7: Network, 8: Rocket
};
const PHASE_DESCRIPTIONS: Record<number, string> = {
  1: 'Analizando tu query y creando el perfil de cliente ideal...',
  2: 'Generando queries de búsqueda optimizadas para múltiples fuentes...',
  3: 'Rastreando Google Maps, directorios y web para encontrar empresas...',
  4: 'Filtrando candidatos por reglas inteligentes + IA ligera...',
  5: 'Scrapeando y analizando la web de cada empresa en profundidad...',
  6: 'Calculando score ICP en 6 dimensiones (reglas + IA)...',
  7: 'Enriqueciendo leads con contacto, CNAE e inteligencia competitiva...',
  8: 'Creando briefs de acción personalizados para cada lead...',
};
const PipelinePhaseCard = ({ phase }: { phase: PhaseStatus }) => {
  const Icon = PHASE_ICONS[phase.phase] || Bot;
  const statusConfig = {
    pending: {
      containerClass: 'bg-secondary/50 border-transparent',
      iconContainerClass: 'bg-muted text-muted-foreground',
      statusIcon: <Icon className="w-4 h-4" />,
      textClass: 'text-muted-foreground',
    },
    running: {
      containerClass: 'bg-primary/5 border-primary/30 shadow-lg shadow-primary/10 ring-1 ring-primary/20',
      iconContainerClass: 'bg-primary/15 text-primary',
      statusIcon: <Loader2 className="w-4 h-4 animate-spin" />,
      textClass: 'text-foreground font-medium',
    },
    completed: {
      containerClass: 'bg-emerald-500/5 border-emerald-500/30',
      iconContainerClass: 'bg-emerald-500/15 text-emerald-600',
      statusIcon: <CheckCircle className="w-4 h-4" />,
      textClass: 'text-emerald-700',
    },
    error: {
      containerClass: 'bg-red-500/5 border-red-500/30',
      iconContainerClass: 'bg-red-500/15 text-red-500',
      statusIcon: <XCircle className="w-4 h-4" />,
      textClass: 'text-red-600',
    },
    skipped: {
      containerClass: 'bg-secondary/30 border-transparent opacity-60',
      iconContainerClass: 'bg-muted text-muted-foreground',
      statusIcon: <Icon className="w-4 h-4" />,
      textClass: 'text-muted-foreground',
    },
  };
  const config = statusConfig[phase.status] || statusConfig.pending;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={cn(
        'flex items-start gap-3 p-3 rounded-xl border transition-all duration-300',
        config.containerClass
      )}
    >
      {/* Icono de estado */}
      <div className={cn(
        'w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-300',
        config.iconContainerClass
      )}>
        {config.statusIcon}
      </div>
      {/* Contenido */}
      <div className="flex-1 min-w-0">
        <p className={cn('text-sm leading-tight', config.textClass)}>
          Fase {phase.phase}: {phase.name}
        </p>
        {/* Descripción cuando está en ejecución */}
        {phase.status === 'running' && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="text-xs text-muted-foreground mt-1"
          >
            {PHASE_DESCRIPTIONS[phase.phase]}
          </motion.p>
        )}
        {/* Barra de progreso cuando está en ejecución */}
        {phase.status === 'running' && phase.progress !== undefined && (
          <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-primary rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${phase.progress}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </div>
        )}
        {/* Error message */}
        {phase.status === 'error' && phase.error && (
          <p className="text-xs text-red-500 mt-1 truncate">{phase.error}</p>
        )}
      </div>
      {/* Tiempo de ejecución cuando completada */}
      {phase.status === 'completed' && phase.startedAt && phase.completedAt && (
        <span className="text-[10px] text-emerald-600/70 tabular-nums shrink-0 mt-0.5">
          {((phase.completedAt - phase.startedAt) / 1000).toFixed(1)}s
        </span>
      )}
    </motion.div>
  );
};
const PipelineProgress = ({ phases, overallProgress }: { phases: PhaseStatus[]; overallProgress: number }) => (
  <div className="space-y-4">
    {/* Barra de progreso general */}
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <p className="text-sm font-medium text-muted-foreground">Progreso General</p>
        <span className="text-sm font-bold tabular-nums">{overallProgress}%</span>
      </div>
      <div className="h-2.5 bg-muted rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-primary to-primary/80 rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${overallProgress}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
    </div>
    {/* Tarjetas de fases */}
    <div className="space-y-2">
      {phases.map(phase => (
        <PipelinePhaseCard key={phase.phase} phase={phase} />
      ))}
    </div>
  </div>
);


// ─── Score Breakdown ─────────────────────────────────────────────

const ScoreDimensionBar = ({ label, score, maxScore, color }: { label: string; score: number; maxScore: number; color: string }) => {
    const percentage = Math.round((score / maxScore) * 100);
    return (
        <div className="space-y-1">
            <div className="flex justify-between text-xs"><span className="text-muted-foreground">{label}</span><span className="font-bold">{score}/{maxScore}</span></div>
            <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
                <motion.div className={cn("h-full rounded-full", color)} initial={{ width: 0 }} animate={{ width: `${percentage}%` }} transition={{ duration: 0.6, ease: "easeOut" }} />
            </div>
        </div>
    );
};

const ScoreBreakdown = ({ dimensions }: { dimensions: ICPScore['dimensions'] }) => {
    const items = [
        { label: 'Sector Fit', score: dimensions.sectorFit.score, max: 20, color: 'bg-blue-500', reason: dimensions.sectorFit.reason },
        { label: 'Volumen Potencial', score: dimensions.volumePotential.score, max: 20, color: 'bg-purple-500', reason: dimensions.volumePotential.reason },
        { label: 'Madurez Digital', score: dimensions.digitalMaturity.score, max: 15, color: 'bg-cyan-500', reason: dimensions.digitalMaturity.reason },
        { label: 'Encaje Internacional', score: dimensions.internationalFit.score, max: 15, color: 'bg-amber-500', reason: dimensions.internationalFit.reason },
        { label: 'Accesibilidad', score: dimensions.accessibility.score, max: 15, color: 'bg-emerald-500', reason: dimensions.accessibility.reason },
        { label: 'Crecimiento', score: dimensions.growthPotential.score, max: 15, color: 'bg-rose-500', reason: dimensions.growthPotential.reason },
    ];
    return (
        <div className="space-y-3">
            {items.map(item => (
                <Tooltip key={item.label}>
                    <TooltipTrigger asChild><div className="cursor-help"><ScoreDimensionBar label={item.label} score={item.score} maxScore={item.max} color={item.color} /></div></TooltipTrigger>
                    <TooltipContent><p className='max-w-xs text-sm'>{item.reason}</p></TooltipContent>
                </Tooltip>
            ))}
        </div>
    );
};

// ─── Detail Panel Info Card ──────────────────────────────────────

const InfoCardDetail = ({ icon: Icon, title, children }: { icon: React.ElementType, title: string, children: React.ReactNode }) => (
    <Card className="p-4 bg-secondary/30">
        <h3 className="font-semibold mb-3 flex items-center gap-2 text-sm"><Icon className="w-4 h-4 text-primary" />{title}</h3>
        {children}
    </Card>
);

// ─── Detail Panel ────────────────────────────────────────────────
const CandidateDetailPanel = ({ candidate, onSave, isSaving, isSaved }: { 
    candidate: EnrichedCandidate | null; 
    onSave: (candidate: EnrichedCandidate) => void; 
    isSaving: boolean; 
    isSaved: boolean; 
}) => {
    if (!candidate) return null;
    const { icpScore, webAnalysis, cnae, competitiveIntel, contact, outreachBrief } = candidate;

    return (
        <SheetContent className="w-full sm:max-w-xl p-0 border-l overflow-hidden flex flex-col">
            <SheetHeader className="p-4 border-b">
                <SheetTitle className="text-xl font-bold truncate">{candidate.name}</SheetTitle>
                {candidate.website && <a href={candidate.website.startsWith('http') ? candidate.website : `https://${candidate.website}`} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline flex items-center gap-1">{candidate.website} <Globe className="w-3 h-3" /></a>}
            </SheetHeader>
            
            <Tabs defaultValue="score" className="flex-1 flex flex-col min-h-0">
                <div className="px-4 border-b">
                    <TabsList className="grid w-full grid-cols-4">
                        <TabsTrigger value="score"><Target className="w-4 h-4 mr-1" />Score</TabsTrigger>
                        <TabsTrigger value="intel"><Brain className="w-4 h-4 mr-1" />Intel</TabsTrigger>
                        <TabsTrigger value="contact"><Users className="w-4 h-4 mr-1" />Contacto</TabsTrigger>
                        <TabsTrigger value="outreach"><Rocket className="w-4 h-4 mr-1" />Outreach</TabsTrigger>
                    </TabsList>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                    <TabsContent value="score" className="m-0 space-y-4">
                        <InfoCardDetail icon={Target} title="Análisis de Score">
                            <div className="text-center mb-4">
                                <p className="text-6xl font-bold">{icpScore.totalScore}</p>
                                <p className="font-semibold">{icpScore.verdict}</p>
                            </div>
                            <ScoreBreakdown dimensions={icpScore.dimensions} />
                        </InfoCardDetail>
                         <InfoCardDetail icon={MessageSquare} title="Justificación de la IA">
                            <p className="text-sm italic text-muted-foreground">"{icpScore.justification}"</p>
                        </InfoCardDetail>
                        <InfoCardDetail icon={TrendingUp} title="Oportunidades">
                            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">{icpScore.opportunities.map((o,i) => <li key={i}>{o}</li>)}</ul>
                        </InfoCardDetail>
                        <InfoCardDetail icon={Shield} title="Riesgos">
                            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">{icpScore.risks.map((r,i) => <li key={i}>{r}</li>)}</ul>
                        </InfoCardDetail>
                    </TabsContent>
                    <TabsContent value="intel" className="m-0 space-y-4">
                        <InfoCardDetail icon={FileText} title="Análisis Web">
                            <p className="text-sm text-muted-foreground mb-2">{webAnalysis.whatTheyDo}</p>
                            <p className="text-xs font-semibold">Productos: {webAnalysis.mainProducts.join(', ')}</p>
                            <p className="text-xs font-semibold">Tech: {webAnalysis.techStack.join(', ')}</p>
                        </InfoCardDetail>
                         {cnae && <InfoCardDetail icon={BarChart} title="Análisis CNAE">
                            <p className="text-sm"><span className="font-bold">{cnae.code}</span> - {cnae.description}</p>
                            <p className="text-xs italic text-muted-foreground mt-1">"{cnae.implications}"</p>
                        </InfoCardDetail>}
                         {competitiveIntel && <InfoCardDetail icon={Users} title="Inteligencia Competitiva">
                            <p className="text-sm text-muted-foreground">{competitiveIntel.marketPosition}</p>
                             <p className="text-xs font-semibold mt-2">Competidores: {competitiveIntel.competitors.join(', ')}</p>
                        </InfoCardDetail>}
                    </TabsContent>
                    <TabsContent value="contact" className="m-0 space-y-4">
                        {contact?.suggestedContact && <InfoCardDetail icon={User} title="Contacto Sugerido">
                             <p className="font-bold text-base">{contact.suggestedContact.role || 'Rol no especificado'}</p>
                             <p className="text-sm text-muted-foreground italic">"{contact.suggestedContact.reasoning}"</p>
                        </InfoCardDetail>}
                        {contact?.emails && contact.emails.length > 0 && <InfoCardDetail icon={Mail} title="Emails">
                            <div className="space-y-1 text-sm">{contact.emails.map(e => <p key={e.value} className="font-mono">{e.value}</p>)}</div>
                        </InfoCardDetail>}
                        {contact?.phones && contact.phones.length > 0 && <InfoCardDetail icon={Phone} title="Teléfonos">
                             <div className="space-y-1 text-sm">{contact.phones.map(p => <p key={p.value} className="font-mono">{p.value}</p>)}</div>
                        </InfoCardDetail>}
                        {contact?.socialProfiles && contact.socialProfiles.length > 0 && <InfoCardDetail icon={LinkIcon} title="Perfiles Sociales">
                           <div className="space-y-1 text-sm">{contact.socialProfiles.map(s => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline block truncate">{s.url}</a>)}</div>
                        </InfoCardDetail>}
                    </TabsContent>
                    <TabsContent value="outreach" className="m-0 space-y-4">
                        {outreachBrief ? (<>
                            <InfoCardDetail icon={Rocket} title="Brief de Contacto">
                                 <p className="text-sm"><span className="font-semibold">Canal:</span> {outreachBrief.recommendedChannel}</p>
                                <p className="text-sm"><span className="font-semibold">Asunto Email:</span> {outreachBrief.suggestedEmailSubject}</p>
                            </InfoCardDetail>
                             <InfoCardDetail icon={Sparkles} title="Gancho Personalizado">
                                <p className="text-sm italic">"{outreachBrief.personalizedHook}"</p>
                            </InfoCardDetail>
                            <InfoCardDetail icon={AlertTriangle} title="Puntos de Dolor">
                                 <ul className="list-disc list-inside space-y-1 text-sm">{outreachBrief.painPoints.map((p, i) => <li key={i}>{p}</li>)}</ul>
                            </InfoCardDetail>
                            <InfoCardDetail icon={Zap} title="Propuesta de Valor">
                                <p className="text-sm italic">"{outreachBrief.valueProposition}"</p>
                            </InfoCardDetail>
                            <InfoCardDetail icon={Info} title="Notas Internas">
                                <p className="text-sm text-muted-foreground">{outreachBrief.internalNotes}</p>
                            </InfoCardDetail>
                        </>) : <p className="text-sm text-center text-muted-foreground">No hay brief disponible.</p>}
                    </TabsContent>
                </div>
            </Tabs>
            <div className="p-4 border-t bg-card">
                <Button size="lg" onClick={() => onSave(candidate)} disabled={isSaving || isSaved} className="w-full">
                    {isSaving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Guardando...</> : isSaved ? <><CheckCircle className="w-4 h-4 mr-2" /> Guardado</> : <><Save className="w-4 h-4 mr-2" /> Guardar Lead</>}
                </Button>
            </div>
        </SheetContent>
    );
};


// ─── Candidate Card ──────────────────────────────────────────────

const CandidateCard = ({ candidate, onSelect, isSaved }: { candidate: EnrichedCandidate; onSelect: () => void; isSaved: boolean }) => {
    const { icpScore } = candidate;
    const verdictColors = { 'Cualificado': 'emerald', 'Dudoso': 'amber', 'Descartado': 'zinc' };
    const color = verdictColors[icpScore.verdict];
    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} onClick={onSelect} className="bg-card border rounded-2xl p-5 cursor-pointer transition-all duration-300 group shadow-md hover:shadow-xl hover:border-primary/30">
            <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0 pr-4">
                    <h3 className="font-bold text-lg truncate">{candidate.name}</h3>
                    {candidate.address && <p className="text-xs text-muted-foreground truncate">{candidate.address}</p>}
                </div>
                <div className={cn("w-14 h-14 rounded-full flex items-center justify-center font-bold text-lg border-2 flex-shrink-0", `bg-${color}-500/10 text-${color}-600 border-${color}-500/50`)}>{icpScore.totalScore}</div>
            </div>
            <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{candidate.webAnalysis.whatTheyDo}</p>
            <div className="grid grid-cols-3 gap-1 mb-3">
                {[{ label: 'Sector', val: icpScore.dimensions.sectorFit.score, max: 20 }, { label: 'Volumen', val: icpScore.dimensions.volumePotential.score, max: 20 }, { label: 'Digital', val: icpScore.dimensions.digitalMaturity.score, max: 15 }].map(d => (
                    <div key={d.label} className="text-center">
                        <div className="w-full bg-secondary rounded-full h-1 overflow-hidden"><div className="h-full bg-primary/60 rounded-full" style={{ width: `${(d.val / d.max) * 100}%` }} /></div>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{d.label}</p>
                    </div>
                ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
                {isSaved ? <Badge variant="outline" className="border-emerald-500/50 bg-emerald-500/10 text-emerald-600"><CheckCircle className="w-3 h-3 mr-1" />Guardado</Badge>
                : <Badge variant="outline" className={cn(`border-${color}-500/50 bg-${color}-500/10 text-${color}-600`)}>{icpScore.verdict}</Badge>}
                {candidate.cnae && <Badge variant="secondary" className="text-[10px]">{candidate.cnae.sector}</Badge>}
                {candidate.outreachBrief && <Badge variant="secondary" className="text-[10px]">📋 Brief listo</Badge>}
                {candidate.contact && candidate.contact.emails.length > 0 && <Badge variant="secondary" className="text-[10px]">📧 Email</Badge>}
            </div>
        </motion.div>
    );
};

// ─── Diagnostics Summary ─────────────────────────────────────────

const DiagnosticsSummary = ({ report }: { report: any }) => {
    const items = [
        { title: 'DESCUBIERTOS', value: report.totalDiscovered, icon: Radar, color: 'text-blue-500' },
        { title: 'ANALIZADOS', value: report.totalAnalyzed, icon: Eye, color: 'text-purple-500' },
        { title: 'CUALIFICADOS', value: report.totalQualified, icon: CheckCircle, color: 'text-emerald-500' },
        { title: 'DUDOSOS', value: report.totalDoubtful, icon: Users, color: 'text-amber-500' },
    ];
    return (
        <div className='w-full'>
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold tracking-tight">Pipeline Completado</h2>
                <div className="flex items-center gap-2 text-xs text-muted-foreground"><Zap className="w-3 h-3" />{(report.executionTimeMs / 1000).toFixed(1)}s | ~{report.estimatedTokens.toLocaleString()} tokens</div>
            </div>
            <div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
                {items.map(item => (
                    <Card key={item.title} className="p-4 flex items-center gap-3">
                        <item.icon className={cn("w-8 h-8", item.color)} />
                        <div><p className="text-2xl font-bold">{item.value}</p><p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{item.title}</p></div>
                    </Card>
                ))}
            </div>
        </div>
    );
};


// ─── Página Principal ────────────────────────────────────────────

function SearchPage() {
    const [query, setQuery] = useState('');
    const [savedLeads, setSavedLeads] = useState<string[]>([]);
    const [savingStates, setSavingStates] = useState<Record<string, boolean>>({});
    const [selectedCandidate, setSelectedCandidate] = useState<EnrichedCandidate | null>(null);
    const { startProspecting, prospectMore, clearResults, isRunning, candidates, report, suggestions, error, originalQuery, overallProgress, phases, runId } = useProspectEngine();
    const { toast } = useToast();
    const firestore = useFirestore();

    const showResults = !isRunning && candidates.length > 0;
    const showEmpty = !isRunning && phases.every(p => p.status === 'completed' || p.status === 'pending') && candidates.length === 0 && report;
    const showInput = !isRunning && !report && !error;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) { toast({ variant: 'destructive', title: 'Campo vacío', description: 'Describe el perfil de cliente que buscas.' }); return; }
        setSavedLeads([]); setSelectedCandidate(null); startProspecting(query);
    };

    const handleSaveLead = async (candidate: EnrichedCandidate) => {
        if (!firestore) {
            toast({ variant: 'destructive', title: 'Error de base de datos', description: 'No se ha podido conectar con Firestore.' });
            return;
        }
        setSavingStates(prev => ({ ...prev, [candidate.id]: true }));

        let coords = null;
        if (candidate.address) {
            const geoResult = await geocodeAddress(candidate.address);
            if (geoResult.data) {
                coords = { lat: geoResult.data.lat, lng: geoResult.data.lng };
            }
        }
        
        const leadData: Omit<Lead, 'historial' | 'proximaAccion' | 'decision' | 'resumen' | 'metricasFinancieras' | 'metricasRiesgo' | 'evidencias' | 'logistica' | 'exclusiones' | 'saturacion' | 'estadoOperativo' | 'contactabilidad' | 'pesoVolumetrico' | 'callPrep'> = {
            id: candidate.id,
            empresa: candidate.name,
            web: candidate.website,
            sector: candidate.cnae?.sector || (candidate.types && candidate.types.length > 0 ? candidate.types[0] : 'Desconocido'),
            direccion: candidate.address,
            coordenadas: coords,
            etapa: 'Nuevo' as Etapa,
            score: candidate.icpScore.totalScore,
            // @ts-ignore
            scoreBreakdown: candidate.icpScore.dimensions,
            fuentes: candidate.webAnalysis.evidence.map(e => ({ id: e.url, nombre: e.snippet.substring(0, 50), url: e.url })),
            enrichmentStatus: 'enriched',
            icpFit: {
                sectorFit: candidate.icpScore.dimensions.sectorFit.score,
                volumePotential: candidate.icpScore.dimensions.volumePotential.score,
                digitalMaturity: candidate.icpScore.dimensions.digitalMaturity.score,
                internationalFit: candidate.icpScore.dimensions.internationalFit.score,
                accessibility: candidate.icpScore.dimensions.accessibility.score,
                growthPotential: candidate.icpScore.dimensions.growthPotential.score,
            },
            // @ts-ignore
            contactInfo: candidate.contact,
            cnae: candidate.cnae,
            competitiveIntel: candidate.competitiveIntel,
            outreachBrief: candidate.outreachBrief,
            aiSummary: {
                whatTheyDo: candidate.webAnalysis.whatTheyDo,
                whyTheyFit: candidate.icpScore.justification,
                risks: candidate.icpScore.risks,
                opportunities: candidate.icpScore.opportunities,
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            prospectRunId: runId,
        };

        try {
            await setDoc(doc(firestore, 'leads', leadData.id), leadData, { merge: true });
            toast({ title: '¡Lead Guardado!', description: `${candidate.name} ha sido añadido a tus registros.` });
            setSavedLeads(prev => [...prev, candidate.id]);
        } catch (err: any) {
            toast({ variant: 'destructive', title: 'Error al Guardar', description: err.message });
        } finally {
            setSavingStates(prev => ({ ...prev, [candidate.id]: false }));
        }
    };

    return (
        <Sheet open={!!selectedCandidate} onOpenChange={(o) => !o && setSelectedCandidate(null)}>
            <TooltipProvider>
                <div className="relative flex flex-col items-center justify-start min-h-[calc(100vh-140px)] w-full overflow-hidden p-4 md:p-8 pt-8 md:pt-16">
                    <SearchBackground />
                    <div className="relative z-10 flex flex-col items-center w-full">
                        <div className="w-full max-w-5xl">
                            {showInput && (
                                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                                    <Header />
                                    <div className='mt-8'>
                                        <SearchBar value={query} onChange={setQuery} onSubmit={handleSubmit} placeholder="Ej: Tiendas de cosmética vegana que envían a toda Europa..." />
                                    </div>
                                </motion.div>
                            )}
                            {isRunning && (
                                <motion.div className="space-y-6 py-8">
                                    <div className="text-center">
                                      <h2 className="text-2xl font-bold tracking-tight">Prospectando...</h2>
                                      <p className="text-muted-foreground text-sm mt-1">"{originalQuery}"</p>
                                    </div>
                                    <PipelineProgress phases={phases} overallProgress={overallProgress} />
                                    <p className="text-xs text-center text-muted-foreground mt-4">
                                      El proceso completo suele tardar entre 2 y 4 minutos.
                                    </p>
                                </motion.div>
                            )}
                            {showResults && report && (
                                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
                                    <div className="text-center">
                                        <p className="text-muted-foreground">Resultados para:</p>
                                        <h1 className="text-3xl font-bold tracking-tight">"{originalQuery}"</h1>
                                    </div>
                                    <DiagnosticsSummary report={report} />
                                    <div>
                                        <h2 className="text-2xl font-bold tracking-tight mb-4">Oportunidades ({candidates.length})</h2>
                                        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
                                            {candidates.map(c => <CandidateCard key={c.id} candidate={c} onSelect={() => setSelectedCandidate(c)} isSaved={savedLeads.includes(c.id)} />)}
                                        </div>
                                    </div>
                                    {report.rejectedDetails.length > 0 && (
                                        <Accordion type="single" collapsible className="bg-card/50 border rounded-xl">
                                            <AccordionItem value="rejected" className="border-b-0">
                                                <AccordionTrigger className="text-muted-foreground hover:text-foreground px-4 py-3">
                                                    <div className="flex items-center gap-2"><XCircle className="w-5 h-5" /><span className="font-semibold">Ver {report.totalRejected} descartados</span></div>
                                                </AccordionTrigger>
                                                <AccordionContent className="p-4 pt-0">
                                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                        {report.rejectedDetails.map((r: any, i: number) => (
                                                            <Card key={i} className="p-3 bg-secondary/50">
                                                                <p className="font-bold text-sm truncate">{r.candidateName}</p>
                                                                <Badge variant="outline" className="text-xs mt-1">{r.rejectReason}</Badge>
                                                            </Card>
                                                        ))}
                                                    </div>
                                                </AccordionContent>
                                            </AccordionItem>
                                        </Accordion>
                                    )}
                                    <div className='text-center space-x-2'>
                                        <Button variant="outline" onClick={() => { clearResults(); setQuery(''); }}>Nueva Búsqueda</Button>
                                        <Button onClick={prospectMore} disabled={isRunning}>
                                            <Sparkles className="w-4 h-4 mr-2" />
                                            Prospectar Más
                                        </Button>
                                    </div>
                                </motion.div>
                            )}
                            {showEmpty && (
                                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center py-16">
                                    <SearchIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                                    <h2 className="text-2xl font-bold">Sin resultados</h2>
                                    {suggestions && (
                                        <div className="mt-4 max-w-2xl mx-auto">
                                            <p className="text-sm text-muted-foreground italic mb-4">{suggestions.reasoning}</p>
                                            <div className="flex flex-wrap justify-center gap-2">
                                                {suggestions.queries.map((q: string, i: number) => <Button key={i} variant="secondary" onClick={() => { setQuery(q); startProspecting(q); }}>{q}</Button>)}
                                            </div>
                                        </div>
                                    )}
                                    <Button variant="outline" className="mt-4" onClick={() => { clearResults(); setQuery(''); }}>Volver</Button>
                                </motion.div>
                            )}
                            {error && !isRunning && (
                                <div className="text-center bg-destructive/10 border border-destructive/20 rounded-lg p-8 mt-12">
                                    <AlertTriangle className="w-12 h-12 mx-auto text-destructive mb-4" />
                                    <p className="font-semibold text-lg text-destructive">Error en el Pipeline</p>
                                    <pre className="text-xs text-left bg-destructive/5 p-4 rounded-md mt-4 font-mono overflow-x-auto">{error}</pre>
                                    <Button variant="outline" onClick={() => { clearResults(); setQuery(''); }} className='mt-4'>Reintentar</Button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </TooltipProvider>
            <CandidateDetailPanel
                candidate={selectedCandidate}
                onSave={handleSaveLead}
                isSaving={selectedCandidate ? !!savingStates[selectedCandidate.id] : false}
                isSaved={selectedCandidate ? savedLeads.includes(selectedCandidate.id) : false}
            />
        </Sheet>
    );
}

export default function SearchPageWrapper() {
    return (
        <Suspense fallback={<div className='flex items-center justify-center h-full'><Loader2 className='w-8 h-8 animate-spin' /></div>}>
            <SearchPage />
        </Suspense>
    );
}
