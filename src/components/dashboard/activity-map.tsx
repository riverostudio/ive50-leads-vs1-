import { Map } from 'lucide-react';
import { StyledCard } from '../ui/styled-card';

export function ActivityMap() {
    return (
        <StyledCard className="lg:col-span-2 relative overflow-hidden min-h-[300px] flex items-center justify-center group">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-500/10 via-card to-card opacity-50"></div>
            
            {/* Hotspots */}
            <div className="absolute top-1/2 left-1/3">
                <div className="w-4 h-4 bg-emerald-500 rounded-full animate-ping absolute"></div>
                <div className="w-4 h-4 bg-emerald-500 rounded-full relative shadow-[0_0_20px_theme(colors.emerald.500)] border-2 border-white"></div>
                <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-card/80 backdrop-blur-sm px-2 py-1 rounded border border-emerald-500/30 text-[10px] text-emerald-600 font-bold whitespace-nowrap">Zona Sur</div>
            </div>
            <div className="absolute top-1/3 right-1/3">
                <div className="w-3 h-3 bg-cyan-500 rounded-full animate-pulse relative shadow-[0_0_20px_theme(colors.cyan.500)]"></div>
                <div className="absolute top-5 left-1/2 -translate-x-1/2 bg-card/80 backdrop-blur-sm px-2 py-1 rounded border border-cyan-500/30 text-[10px] text-cyan-600 font-bold whitespace-nowrap">Corredor</div>
            </div>

            <div className="relative z-10 text-center">
                <Map className="w-12 h-12 text-emerald-500/50 mx-auto mb-2" />
                <h3 className="text-xl font-bold text-foreground">Radar de Actividad</h3>
                <p className="text-muted-foreground text-sm">Monitorizando zonas industriales en tiempo real</p>
            </div>
        </StyledCard>
    );
}
