import Link from 'next/link';
import { ETAPAS, LEADS } from '@/lib/data';
import type { Etapa, Lead } from '@/lib/types';

const stageColors: Record<Etapa, { bg: string; text: string; border: string }> = {
  "Nuevo": { bg: "bg-cyan-500/10", text: "text-cyan-600", border: "border-cyan-500/50" },
  "Investigando": { bg: "bg-purple-500/10", text: "text-purple-600", border: "border-purple-500/50" },
  "Contactado": { bg: "bg-amber-500/10", text: "text-amber-600", border: "border-amber-500/50" },
  "Reunión": { bg: "bg-blue-500/10", text: "text-blue-600", border: "border-blue-500/50" },
  "Oportunidad": { bg: "bg-emerald-500/10", text: "text-emerald-600", border: "border-emerald-500/50" },
  "Descartado": { bg: "bg-zinc-500/10", text: "text-zinc-600", border: "border-zinc-500/50" },
};

const LeadCard = ({ lead }: { lead: Lead }) => {
  const stageColor = stageColors[lead.etapa] || stageColors["Descartado"];
  const scoreColor = lead.score >= 90 ? 'text-emerald-500' : lead.score >= 80 ? 'text-amber-500' : 'text-muted-foreground';

  return (
    <Link href={`/dashboard/leads?id=${lead.id}`} passHref>
      <div
        className="bg-card border-l-4 rounded-lg rounded-l-none p-4 cursor-pointer transition-all duration-200 group relative hover:shadow-lg hover:scale-[1.02] border-b border-r border-t border-border"
        style={{ borderLeftColor: `hsl(var(--${lead.etapa === "Oportunidad" ? 'primary' : lead.etapa === "Nuevo" ? "accent" : 'muted-foreground'}))` }}
      >
        <div className="absolute top-3 right-3">
          <span className={`text-base font-bold ${scoreColor}`}>
            {lead.score}
          </span>
        </div>
        <div className="pr-10">
          <p className="font-bold text-foreground group-hover:text-emerald-600 transition-colors truncate">{lead.empresa}</p>
          <p className="text-xs text-muted-foreground">{lead.zona}</p>
        </div>
        <div className="flex flex-wrap gap-1 mt-3">
          {lead.señales.slice(0, 3).map((s, i) => (
            <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-secondary border border-border text-muted-foreground">{s}</span>
          ))}
        </div>
      </div>
    </Link>
  )
};

export default function PipelinePage() {
  return (
    <div className="h-[calc(100vh-140px)] overflow-x-auto pb-4 animate-in fade-in duration-500">
      <div className="flex gap-6 min-w-max px-2 h-full">
        {ETAPAS.map((etapa) => {
          const leadsInStage = LEADS.filter(l => l.etapa === etapa);
          const colors = stageColors[etapa] || stageColors['Descartado'];
          return (
            <div key={etapa} className="w-80 flex-shrink-0 flex flex-col">
              <div className="flex justify-between items-center mb-4 px-2">
                <h3 className={`font-bold uppercase text-sm tracking-wider flex items-center gap-2 ${colors.text}`}>
                  <span className={`w-2 h-2 rounded-full ${colors.bg.replace('/10', '/50')}`}></span>
                  {etapa}
                </h3>
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${colors.bg} ${colors.text}`}>{leadsInStage.length}</span>
              </div>
              <div className="space-y-3 h-full overflow-y-auto custom-scrollbar pr-2 pb-10 bg-secondary/30 rounded-lg p-2">
                {leadsInStage.length > 0 ? (
                  leadsInStage.map(lead => (
                    <LeadCard key={lead.id} lead={lead} />
                  ))
                ) : (
                  <div className="text-center text-xs text-muted-foreground py-10">
                    No hay leads en esta etapa
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  );
}
