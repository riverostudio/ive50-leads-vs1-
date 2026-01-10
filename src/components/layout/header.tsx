
"use client";

import { usePathname } from 'next/navigation';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { PanelLeft } from 'lucide-react';

export function Header() {
  const pathname = usePathname();

  const getTitle = () => {
    if (pathname === '/dashboard') return "Centro de Mando";
    if (pathname === '/dashboard/registros') return "Registros de Empresas";
    if (pathname === '/dashboard/search') return "Explorador Inteligente";
    if (pathname === '/dashboard/pipeline') return "Flujo de Ventas";
    if (pathname === '/dashboard/tour') return "Tour de Explicación";
    return "Dashboard";
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md px-4 sm:px-8 py-4 flex justify-between items-center">
      <div className="flex items-center gap-2">
         <SidebarTrigger className="md:hidden">
            <PanelLeft />
         </SidebarTrigger>
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
            {getTitle()}
          </h2>
          <p className="text-xs text-zinc-500 font-mono mt-1 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            SISTEMA ONLINE • v2.4.0
          </p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary border border-border">
          <span className="text-xs text-zinc-500">API Status:</span>
          <span className="text-xs font-bold text-emerald-500">Normal</span>
        </div>
        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-cyan-500 p-[2px]">
          <div className="w-full h-full rounded-full bg-background flex items-center justify-center">
            <span className="font-bold text-foreground text-xs">YO</span>
          </div>
        </div>
      </div>
    </header>
  );
}
