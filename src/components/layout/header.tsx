
"use client";

import { usePathname, useRouter } from 'next/navigation';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Route, LogOut, User as UserIcon, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/firebase';
import { useSearch } from '@/hooks/use-search-store';
import { useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '../ui/button';

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuth();
  const { isSearching, searchResult } = useSearch();
  const [prevIsSearching, setPrevIsSearching] = useState(isSearching);
  const { toast } = useToast();

  useEffect(() => {
    // Detect when search has finished
    if (prevIsSearching && !isSearching && searchResult && pathname !== '/dashboard/search') {
      toast({
        title: "¡Búsqueda completada! ✨",
        description: `La IA ha encontrado ${searchResult.leads.length} nuevos prospectos.`,
        action: (
          <Button size="sm" onClick={() => router.push('/dashboard/search')}>
            Ver Resultados
          </Button>
        ),
        duration: 10000,
      });
    }
    setPrevIsSearching(isSearching);
  }, [isSearching, prevIsSearching, searchResult, pathname, router, toast]);

  const getTitle = () => {
    if (pathname === '/dashboard') return "Centro de Mando";
    if (pathname === '/dashboard/registros') return "Registros de Empresas";
    if (pathname === '/dashboard/search') return "Explorador Inteligente";
    if (pathname === '/dashboard/pipeline') return "Flujo de Ventas";
    if (pathname === '/dashboard/tour') return "Tour de Explicación";
    return "Dashboard";
  };
  
  const handleLogout = async () => {
    await auth.signOut();
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md px-4 sm:px-8 py-4 flex justify-between items-center">
      <div className="flex items-center gap-2">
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
        {isSearching && (
          <div className="hidden md:flex items-center gap-2 text-sm text-primary font-semibold animate-pulse">
            <Sparkles className="w-4 h-4" />
            <span>IA Buscando...</span>
          </div>
        )}
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-cyan-500 p-[2px] transition-all duration-300 hover:scale-110 hover:shadow-lg hover:shadow-primary/30">
                  <div className="w-full h-full rounded-full bg-background flex items-center justify-center">
                    <span className="font-bold text-foreground text-xs">YO</span>
                  </div>
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end">
                <DropdownMenuLabel className='flex items-center gap-2'>
                  <UserIcon className='w-4 h-4 text-muted-foreground' />
                  <span>Mi Cuenta</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <Link href="/dashboard/tour">
                    <DropdownMenuItem>
                        <Route className="mr-2 h-4 w-4" />
                        <span>Tour de Explicación</span>
                    </DropdownMenuItem>
                </Link>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-red-500 focus:bg-red-500/10 focus:text-red-600">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Desconectar</span>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
