import { KpiCard } from "@/components/dashboard/kpi-card";
import { ActivityMap } from "@/components/dashboard/activity-map";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { Database, Zap, TrendingUp, Bot } from "lucide-react";

export default function DashboardPage() {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard titulo="Total Leads" valor="1,240" icon={Database} color="blanco" tendencia="+12%" />
        <KpiCard titulo="Oportunidades" valor="85" icon={Zap} color="verde" tendencia="+5%" />
        <KpiCard titulo="Ratio Conversión" valor="18.2%" icon={TrendingUp} color="morado" />
        <KpiCard titulo="Acciones IA" valor="342" icon={Bot} color="cian" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ActivityMap />
        </div>
        <ActivityFeed />
      </div>
    </div>
  );
}
