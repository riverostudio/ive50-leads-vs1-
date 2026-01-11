

"use client";

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import type { Etapa, Lead } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Phone, Mail, MessageSquare, Globe, MoveRight, ChevronRight, Loader2, Edit, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { IcpChecklistItem, EvidenceItem } from '../registros/page'; // Re-using components
import { LEADS } from '@/lib/data';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

const stageConfig: Record<Etapa, { title: string; color: string }> = {
  "Nuevo": { title: "Nuevos Leads", color: "cyan" },
  "Investigando": { title: "Calificando", color: "purple" },
  "Contactado": { title: "Llamar Hoy", color: "amber" },
  "Reunión": { title: "Seguimiento", color: "blue" },
  "Oportunidad": { title: "Oportunidad", color: "emerald" },
  "Descartado": { title: "Cerrado", color: "zinc" },
};

const stageColors: Record<string, { bg: string; text: string; border: string }> = {
  cyan: { bg: "bg-cyan-500/10", text: "text-cyan-600", border: "border-cyan-500" },
  purple: { bg: "bg-purple-500/10", text: "text-purple-600", border: "border-purple-500" },
  amber: { bg: "bg-amber-500/10", text: "text-amber-600", border: "border-amber-500" },
  blue: { bg: "bg-blue-500/10", text: "text-blue-600", border: "border-blue-500" },
  emerald: { bg: "bg-emerald-500/10", text: "text-emerald-600", border: "border-emerald-500" },
  zinc: { bg: "bg-zinc-500/10", text: "text-zinc-600", border: "border-zinc-500" },
};


const LeadCard = ({ lead, onSelect }: { lead: Lead, onSelect: (lead: Lead) => void }) => {
  const scoreColor = lead.score >= 90 ? 'text-emerald-500' : lead.score >= 80 ? 'text-amber-500' : 'text-muted-foreground';

  return (
    <div 
        onClick={() => onSelect(lead)}
        className="bg-card border border-border rounded-xl p-4 cursor-pointer transition-all duration-200 group relative hover:shadow-lg hover:border-primary/50"
    >
      <div className="flex justify-between items-start">
        <p className="font-bold text-foreground group-hover:text-primary transition-colors pr-10 truncate">{lead.empresa}</p>
        <span className={`text-xl font-bold ${scoreColor}`}>{lead.score}</span>
      </div>
      
      <p className="text-xs text-muted-foreground italic mt-1">"{lead.decision?.razon}"</p>

      <div className="flex flex-wrap gap-1.5 mt-3">
        <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary border text-foreground font-medium">{lead.sector}</span>
        {lead.señales && lead.señales[0] &&
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary border text-muted-foreground">{lead.señales[0]}</span>
        }
      </div>

      <div className="border-t border-dashed border-border my-3"></div>

      <div>
        <p className="text-xs font-semibold text-muted-foreground">Próxima acción:</p>
        <p className="text-sm font-bold text-foreground">📞 Llamar Hoy 16:30</p>
      </div>

      <div className="flex items-center gap-1 mt-3 border-t border-border pt-3">
        <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-primary"><Phone className="w-4 h-4" /></Button>
        <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-primary"><Mail className="w-4 h-4" /></Button>
        <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-primary"><Globe className="w-4 h-4" /></Button>
      </div>
    </div>
  );
};


const LeadDetailPanel = ({lead, onUpdateLead}: {lead: Lead | null, onUpdateLead: (updatedLead: Lead) => void}) => {
    const [newNote, setNewNote] = useState('');
    const { toast } = useToast();

    if (!lead) return null;

    const handleSaveNote = () => {
        if (!newNote.trim()) {
            toast({
                variant: 'destructive',
                title: 'Nota vacía',
                description: 'Por favor, escribe algo en la nota.',
            });
            return;
        }

        const updatedHistory = [
            ...(lead.historial || []),
            {
                fecha: new Date().toISOString(),
                usuario: 'Álvaro', // This would be dynamic in a real app
                nota: newNote,
            }
        ];

        onUpdateLead({ ...lead, historial: updatedHistory });
        setNewNote('');
        toast({
            title: 'Nota guardada',
            description: `Se ha añadido una nueva nota al historial de ${lead.empresa}.`,
        });
    };
    

    return (
        <div className="h-full flex flex-col">
             <SheetHeader className="p-6 border-b bg-card/95 backdrop-blur-sm sticky top-0">
                <SheetTitle className="text-2xl font-bold">{lead.empresa}</SheetTitle>
                <a href={lead.web && lead.web.startsWith('http') ? lead.web : `https://${lead.web}`} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline flex items-center gap-1">
                    {lead.web} <Globe className="w-3 h-3" />
                </a>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                {/* Resumen Ejecutivo */}
                <div className='space-y-3'>
                    <h3 className="font-semibold text-lg text-foreground">Resumen Ejecutivo</h3>
                    <p className="text-sm text-muted-foreground">{lead.resumen.que_hace}</p>
                    <ul className="space-y-1.5 text-sm">
                        <li className='flex items-start gap-2'><div><span className='font-semibold text-emerald-600'>Encaja:</span> {lead.resumen.por_que_encaja}</div></li>
                        <li className='flex items-start gap-2'><div><span className='font-semibold text-red-600'>Riesgos:</span> {lead.resumen.riesgos}</div></li>
                    </ul>
                </div>
                 <hr className='border-border' />
                {/* ICP Fit */}
                <div className='space-y-3'>
                    <h3 className="font-semibold text-lg">ICP Fit (Checklist)</h3>
                    <div className="space-y-2">
                        <IcpChecklistItem label="Ubicación Madrid (Operativa)" value={lead.icpFit.madrid_operativo} />
                        <IcpChecklistItem label="Actividad Internacional" value={lead.icpFit.internacional} />
                        <IcpChecklistItem label="Formato Parcel (<25kg)" value={lead.icpFit.parcel_fit} />
                        <IcpChecklistItem label="Volumen >50/día (Estimado)" value={lead.icpFit.volumen_estimado} />
                    </div>
                </div>
                 <hr className='border-border' />
                {/* Contacto y Guion */}
                 <div className='space-y-4'>
                    <h3 className="font-semibold text-lg">Contacto y Guion</h3>
                    <div className="p-4 bg-secondary/50 rounded-lg border space-y-4 text-sm">
                        <div>
                            <p className="text-muted-foreground">Posible Contacto Objetivo:</p>
                            <p className="font-semibold text-foreground">{lead.callPrep.contacto_sugerido}</p>
                        </div>
                        <div className="p-4 bg-background rounded-lg border border-dashed border-primary/50">
                            <h5 className='font-semibold text-primary mb-2'>Guion de Llamada Rápido</h5>
                            <p className='text-sm text-foreground/90'>{lead.callPrep.guion}</p>
                        </div>
                    </div>
                 </div>
                 <hr className='border-border' />
                {/* Historial */}
                <div className='space-y-4'>
                    <h3 className="font-semibold text-lg">Historial y Notas</h3>
                    <div className="space-y-4">
                        <div className="space-y-2">
                             <Textarea 
                                value={newNote}
                                onChange={(e) => setNewNote(e.target.value)}
                                className="w-full bg-secondary/50 border-border rounded-lg p-2 text-sm" 
                                rows={4} 
                                placeholder="Añadir notas de la llamada, próxima acción..."
                            />
                            <Button onClick={handleSaveNote} size="sm" className="w-full">
                                <Save className="w-4 h-4 mr-2" /> Guardar Nota
                            </Button>
                        </div>
                        
                        {(lead.historial && lead.historial.length > 0) ? (
                            <div className="space-y-4">
                                {lead.historial.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()).map((item, index) => (
                                    <div key={index} className="text-sm p-3 rounded-lg border bg-card/80">
                                        <p className="font-semibold text-foreground">{item.nota}</p>
                                        <p className="text-xs text-muted-foreground mt-2">
                                            {item.usuario} - {format(parseISO(item.fecha), "d 'de' LLLL 'de' yyyy 'a las' HH:mm", { locale: es })}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-sm text-center text-muted-foreground italic py-4">
                                No hay acciones previas.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};


export default function PipelinePage() {
  const pipelineStages: Etapa[] = ["Nuevo", "Investigando", "Contactado", "Reunión", "Oportunidad", "Descartado"];
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate fetching data
    setLeads(LEADS);
    setIsLoading(false);
  }, []);

  const handleUpdateLead = (updatedLead: Lead) => {
    setLeads(prevLeads => prevLeads.map(l => l.id === updatedLead.id ? updatedLead : l));
    setSelectedLead(updatedLead); // Keep the panel open with updated info
  };
  
  return (
    <Sheet open={!!selectedLead} onOpenChange={(open) => !open && setSelectedLead(null)}>
        <div className="h-[calc(100vh-140px)] flex flex-col animate-in fade-in duration-500">
            <div className="px-2 pb-4 flex justify-between items-center">
                 <h2 className="text-xl font-semibold text-foreground">Flujo de Ventas</h2>
                 <Button className="bg-primary/90 hover:bg-primary">
                    ▶ Modo Llamadas
                 </Button>
            </div>
            <div className="flex-1 overflow-x-auto pb-4">
              <div className="flex gap-6 min-w-max px-2 h-full">
                {isLoading ? (
                     <div className='w-full flex items-center justify-center gap-2 text-muted-foreground'>
                        <Loader2 className="w-6 h-6 animate-spin" />
                        <span>Cargando leads...</span>
                    </div>
                ) : (
                pipelineStages.map((etapa) => {
                  const stageLeads = (leads || []).filter(l => l.etapa === etapa);
                  const config = stageConfig[etapa] || stageConfig['Descartado'];
                  const colors = stageColors[config.color];

                  return (
                    <div key={etapa} className="w-80 flex-shrink-0 flex flex-col">
                      <div className={cn("flex justify-between items-center mb-4 px-2 pb-2 border-b-2", colors.border)}>
                        <h3 className={`font-bold uppercase text-sm tracking-wider flex items-center gap-2 ${colors.text}`}>
                          {config.title}
                        </h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${colors.bg} ${colors.text}`}>{stageLeads.length}</span>
                      </div>
                       <div className="space-y-3 h-full overflow-y-auto custom-scrollbar pr-2 pb-10 bg-secondary/30 rounded-lg p-2">
                        {stageLeads.length > 0 ? (
                            <SheetTrigger asChild>
                                <div>
                                    {stageLeads.map(lead => (
                                        <div key={lead.id} className="mb-3">
                                            <LeadCard lead={lead} onSelect={setSelectedLead} />
                                        </div>
                                    ))}
                                </div>
                            </SheetTrigger>
                        ) : (
                          <div className="text-center text-xs text-muted-foreground py-10">
                            No hay leads en esta etapa
                          </div>
                        )}
                      </div>
                    </div>
                  )
                }))}
              </div>
            </div>
        </div>
        <SheetContent className="w-full sm:max-w-2xl p-0 bg-card border-l overflow-hidden">
            <LeadDetailPanel lead={selectedLead} onUpdateLead={handleUpdateLead} />
        </SheetContent>
    </Sheet>
  );
}
