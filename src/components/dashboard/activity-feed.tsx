import { Activity } from 'lucide-react';
import { StyledCard } from '../ui/styled-card';

const recentActivity = [
    { txt: "Lead 'Reyca' cualificado por IA", tiempo: "Hace 2 min", tipo: "ia" as const },
    { txt: "Sincronización con Notion completada", tiempo: "Hace 15 min", tipo: "sync" as const },
    { txt: "Nuevo escaneo en Getafe iniciado", tiempo: "Hace 1h", tipo: "sys" as const },
];

export function ActivityFeed() {
    const typeColors = {
        ia: 'bg-emerald-500',
        sync: 'bg-zinc-400',
        sys: 'bg-zinc-600'
    }
    return (
        <StyledCard className="flex flex-col">
            <h3 className="text-sm font-bold text-muted-foreground mb-4 flex items-center gap-2 uppercase tracking-wider">
                <Activity className="w-4 h-4 text-emerald-500" /> Actividad Reciente
            </h3>
            <div className="space-y-4 relative">
                <div className="absolute left-1.5 top-2 bottom-2 w-0.5 bg-border"></div>
                
                {recentActivity.map((item, i) => (
                    <div key={i} className="flex gap-4 relative items-start">
                        <div className={`w-3.5 h-3.5 rounded-full border-2 border-background z-10 mt-1 shadow-md ${typeColors[item.tipo]}`}></div>
                        <div>
                            <p className="text-sm text-foreground font-medium leading-none">{item.txt}</p>
                            <p className="text-[10px] text-muted-foreground mt-1.5 font-mono">{item.tiempo}</p>
                        </div>
                    </div>
                ))}
            </div>
        </StyledCard>
    );
}
