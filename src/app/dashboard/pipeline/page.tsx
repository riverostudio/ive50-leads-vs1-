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
                <h3 className="text-zinc-300 font-bold uppercase text-sm tracking-wider">{etapa}</h3>
                <span className="bg-zinc-800 text-zinc-400 text-xs px-2 py-1 rounded-full font-semibold">{leadsInStage.length}</span>
              </div>
              <div className="space-y-3 h-full overflow-y-auto custom-scrollbar pr-2">
                {leadsInStage.map(lead => (
                  <Link href={`/dashboard/leads?id=${lead.id}`} key={lead.id} passHref>
                    <div
                       className="bg-zinc-800/50 hover:bg-zinc-800 border border-zinc-700 hover:border-emerald-500/50 p-4 rounded-xl cursor-pointer transition-all hover:scale-[1.02] hover:shadow-lg group"
                    >
                      <div className="flex justify-between mb-2">
                         <span className="text-white font-bold group-hover:text-emerald-400 transition-colors">{lead.empresa}</span>
                         <span className="text-xs font-mono text-zinc-500">{lead.score}</span>
                      </div>
                      <div className="flex gap-2 mb-3">
                         {lead.señales.slice(0,2).map((s,i) => <span key={i} className="text-[9px] bg-black/40 px-1.5 py-0.5 rounded border border-zinc-700 text-zinc-400">{s}</span>)}
                      </div>
                      <div className="text-[10px] text-zinc-600 flex justify-between items-center pt-2 border-t border-white/5">
                         <span>{lead.zona}</span>
                         {lead.sincronizado && <LinkIcon className="w-3 h-3 text-zinc-500" />}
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
