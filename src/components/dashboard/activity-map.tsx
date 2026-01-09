import { Map } from 'lucide-react';
import { StyledCard } from '../ui/styled-card';

export function ActivityMap() {
    return (
        <StyledCard className="lg:col-span-2 relative overflow-hidden min-h-[300px] flex items-center justify-center group">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-900/40 via-black to-black opacity-50"></div>
            <div className="absolute inset-0 bg-[size:50px_50px] bg-grid-white/[0.02] [mask-image:linear-gradient(0deg,white,transparent)]"></div>
            
            {/* Hotspots */}
            <div className="absolute top-1/2 left-1/3">
                <div className="w-4 h-4 bg-emerald-500 rounded-full animate-ping absolute"></div>
                <div className="w-4 h-4 bg-emerald-500 rounded-full relative shadow-[0_0_20px_emerald] border-2 border-white"></div>
                <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-black/80 px-2 py-1 rounded border border-emerald-500/30 text-[10px] text-emerald-400 whitespace-nowrap">Zona Sur</div>
            </div>
            <div className="absolute top-1/3 right-1/3">
                <div className="w-3 h-3 bg-cyan-500 rounded-full animate-pulse relative shadow-[0_0_20px_cyan]"></div>
                <div className="absolute top-5 left-1/2 -translate-x-1/2 bg-black/80 px-2 py-1 rounded border border-cyan-500/30 text-[10px] text-cyan-400 whitespace-nowrap">Corredor</div>
            </div>

            <div className="relative z-10 text-center">
                <Map className="w-12 h-12 text-emerald-500/50 mx-auto mb-2" />
                <h3 className="text-xl font-bold text-white">Radar de Actividad</h3>
                <p className="text-zinc-500 text-sm">Monitorizando zonas industriales en tiempo real</p>
            </div>
        </StyledCard>
    );
}
