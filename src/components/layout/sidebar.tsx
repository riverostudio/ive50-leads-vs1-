
"use client";

import { LayoutGrid, Bot, Database, KanbanSquare, Zap, LogOut, Route } from "lucide-react";
import { NavButton } from "./nav-button";
import { useRouter } from "next/navigation";
import { SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarMenuButton } from "@/components/ui/sidebar";
import Link from "next/link";

export function AppSidebar() {
  const router = useRouter();

  const handleLogout = () => {
    router.push('/');
  };

  return (
    <>
      <SidebarHeader>
        <div className="p-2 flex items-center gap-3">
          <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-500/50">
            <Zap className="w-5 h-5 text-white fill-white" />
          </div>
          <span className="font-bold text-lg text-foreground tracking-tight">Hive<span className="text-emerald-500">50</span></span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
            <NavButton href="/dashboard" icon={LayoutGrid} label="Centro de Mando" />
            <NavButton href="/dashboard/registros" icon={Database} label="Registros" />
            <NavButton href="/dashboard/search" icon={Bot} label="Buscador IA" badge="Nuevo" />
            <NavButton href="/dashboard/pipeline" icon={KanbanSquare} label="Pipeline" />
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarGroup>
            <Link href="/dashboard/tour" passHref>
               <SidebarMenuButton className="w-full justify-start text-zinc-500 hover:bg-black/5 hover:text-foreground border border-transparent mb-2">
                 <Route className="w-5 h-5" />
                 <span>Tour de Explicación</span>
               </SidebarMenuButton>
            </Link>
            <button onClick={handleLogout} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-red-500/10 hover:text-red-500 text-zinc-500 transition-all group">
              <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
              <span className="text-sm font-medium">Desconectar</span>
            </button>
        </SidebarGroup>
      </SidebarFooter>
    </>
  );
}
