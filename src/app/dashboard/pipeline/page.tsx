import Link from 'next/link';
import { ETAPAS, LEADS } from '@/lib/data';
import { Link as LinkIcon } from 'lucide-react';

export default function PipelinePage() {
  return (
    <div className="h-[calc(100vh-140px)] overflow-x-auto pb-4 animate-in fade-in duration-500">
      <div className="flex gap-6 min-w-max px-2 h-full">
        {ETAPAS.map((etapa) => {
          const leadsInStage = LEADS.filter(l => l.etapa === etapa);
          return (
            <div key={etapa} className="w-80 flex-shrink-0">
              <div className="flex justify-between items-center mb-4 px-2">
                <h3 className="text-muted-foreground font-bold uppercase text-sm tracking-wider">{etapa}</h3>
                <span className="bg-secondary text-secondary-foreground text-xs px-2 py-1 rounded-full font-semibold">{leadsInStage.length}</span>
              </div>
              <div className="space-y-3 h-full overflow-y-auto custom-scrollbar pr-2">
                {leadsInStage.map(lead => (
                  <Link href={`/dashboard/leads?id=${lead.id}`} key={lead.id} passHref>
                    <div
                       className="bg-card hover:bg-white border border-border hover:border-emerald-500/50 p-4 rounded-xl cursor-pointer transition-all hover:scale-[1.02] hover:shadow-lg group"
                    >
                      <div className="flex justify-between mb-2">
                         <span className="text-foreground font-bold group-hover:text-emerald-600 transition-colors">{lead.empresa}</span>
                         <span className="text-xs font-mono text-muted-foreground">{lead.score}</span>
                      </div>
                      <div className="flex gap-2 mb-3">
                         {lead.señales.slice(0,2).map((s,i) => <span key={i} className="text-[9px] bg-secondary px-1.5 py-0.5 rounded border border-border text-muted-foreground">{s}</span>)}
                      </div>
                      <div className="text-[10px] text-muted-foreground flex justify-between items-center pt-2 border-t border-border">
                         <span>{lead.zona}</span>
                         {lead.sincronizado && <LinkIcon className="w-3 h-3" />}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  );
}
