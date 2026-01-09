"use client";

import { LayoutDashboard, Bot, Database, KanbanSquare, Zap, LogOut } from "lucide-react";
import { NavButton } from "./nav-button";
import { useRouter } from "next/navigation";

export function Sidebar() {
  const router = useRouter();

  const handleLogout = () => {
    router.push('/');
  };

  return (
    <aside className="w-20 lg:w-64 border-r border-white/5 flex flex-col bg-zinc-950/50 backdrop-blur-xl z-20">
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center shadow-[0_0_15px_emerald] shadow-emerald-500/50">
          <Zap className="w-5 h-5 text-white fill-white" />
        </div>
        <span className="font-bold text-lg text-white hidden lg:block tracking-tight">Hive<span className="text-emerald-500">50</span></span>
      </div>

      <nav className="flex-1 px-3 space-y-2 mt-4">
        <NavButton href="/dashboard" icon={LayoutDashboard} label="Panel Principal" />
        <NavButton href="/dashboard/search" icon={Bot} label="Buscador IA" badge="Nuevo" />
        <NavButton href="/dashboard/leads" icon={Database} label="Base de Datos" />
        <NavButton href="/dashboard/pipeline" icon={KanbanSquare} label="Gestión (Pipeline)" />
      </nav>

      <div className="p-4 border-t border-white/5 mt-auto">
        <button onClick={handleLogout} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-red-500/10 hover:text-red-400 text-zinc-500 transition-all group">
          <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span className="hidden lg:block text-sm font-medium">Desconectar</span>
        </button>
      </div>
    </aside>
  );
}
