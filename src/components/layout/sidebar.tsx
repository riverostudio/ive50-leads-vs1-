
"use client";

import { LayoutGrid, Bot, Database, KanbanSquare, Zap, PanelLeft } from "lucide-react";
import { NavButton } from "./nav-button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { SidebarContent, SidebarGroup, SidebarHeader } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

export function AppSidebar() {
  return (
    <>
      <SidebarHeader className="h-20">
        <div className={cn(
            "flex items-center justify-between",
            "group-data-[collapsible=icon]:justify-center"
          )}>
          <div className="p-2 flex items-center gap-3 group-data-[collapsible=icon]:hidden">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-500/50">
              <Zap className="w-5 h-5 text-white fill-white" />
            </div>
            <span className="font-bold text-lg text-foreground tracking-tight">Hive<span className="text-emerald-500">50</span></span>
          </div>
          <SidebarTrigger>
            <PanelLeft />
          </SidebarTrigger>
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
    </>
  );
}
