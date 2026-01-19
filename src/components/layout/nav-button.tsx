
"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideProps } from "lucide-react";
import { SidebarMenuButton } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { useSearch } from "@/hooks/use-search-store";
import { Loader2 } from "lucide-react";
import { useTaskManager } from "@/hooks/use-task-manager";

interface NavButtonProps {
  href: string;
  icon: React.ForwardRefExoticComponent<Omit<LucideProps, "ref"> & React.RefAttributes<SVGSVGElement>>;
  label: string;
  badge?: string;
}

export function NavButton({ href, icon: Icon, label, badge }: NavButtonProps) {
  const pathname = usePathname();
  const activo = pathname === href;
  const { isSearching, hasUnseenResults } = useSearch();
  const { tasks } = useTaskManager();
  
  const isSearchButton = href === '/dashboard/search';
  const isRegistrosButton = href === '/dashboard/registros';

  const isInvestigating = useMemo(() => 
    tasks.some(task => task.name.startsWith('Investigación') && task.status === 'running'),
    [tasks]
  );

  return (
    <Link href={href} passHref>
      <SidebarMenuButton
        asChild
        isActive={activo}
        className={cn(
            "group relative justify-start transition-all duration-300",
            activo 
                ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-lg shadow-emerald-500/10' 
                : 'text-zinc-500 hover:bg-black/5 hover:text-foreground border border-transparent'
        )}
        tooltip={{
          children: label,
          className: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
        }}
      >
        <span>
          <span className={`transition-transform duration-300 ${activo ? 'scale-110' : 'group-hover:scale-110'}`}>
            <Icon size={20} strokeWidth={activo ? 2.5 : 2} />
          </span>
          <span className="flex-1">{label}</span>
          
          {isSearchButton && isSearching && (
            <Loader2 className="ml-auto h-4 w-4 animate-spin text-muted-foreground" />
          )}

          {isRegistrosButton && isInvestigating && activo && (
            <Loader2 className="ml-auto h-4 w-4 animate-spin text-muted-foreground" />
          )}

          {isSearchButton && hasUnseenResults && !isSearching && !activo && (
             <span className="absolute right-3 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_theme(colors.emerald.500)]"></span>
          )}

          {isRegistrosButton && isInvestigating && !activo && (
             <span className="absolute right-3 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full bg-blue-500 shadow-[0_0_8px_theme(colors.blue.500)]"></span>
          )}

          {badge && (
            <span className="absolute right-3 text-[9px] bg-emerald-500 text-white font-bold px-1.5 py-0.5 rounded shadow-lg shadow-emerald-500/50 group-data-[collapsible=icon]:hidden">
              {badge}
            </span>
          )}
          {activo && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_10px_theme(colors.emerald.500)]"></div>}
        </span>
      </SidebarMenuButton>
    </Link>
  );
}
