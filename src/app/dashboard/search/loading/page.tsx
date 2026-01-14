
"use client";

import { Button } from "@/components/ui/button";
import LoadingLines from "@/components/ui/loading-lines";
import { useSearch } from "@/hooks/use-search-store";
import { ArrowLeft, CheckCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function SearchLoadingPage() {
    const router = useRouter();
    const { isSearching, searchQuery, searchResult } = useSearch();

    useEffect(() => {
        // If the user lands on this page but no search is active, redirect them.
        if (!isSearching && !searchResult) {
            router.replace('/dashboard/search');
        } else if (!isSearching && searchResult) {
            // When search is done, redirect to the new results page
            router.replace('/dashboard/search/results');
        }
    }, [isSearching, searchResult, router]);


    return (
        <div className="w-full h-full flex flex-col items-center justify-center text-center p-4">
            <div className="absolute top-6 left-6">
                <Button variant="ghost" onClick={() => router.push('/dashboard')}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Volver al Dashboard
                </Button>
            </div>
            
            {isSearching ? (
                <>
                    <LoadingLines />
                    <p className="text-lg font-semibold mt-8 animate-pulse">
                        Buscando leads para: <span className="text-primary">&quot;{searchQuery}&quot;</span>
                    </p>
                    <p className="text-muted-foreground mt-2">
                        Puedes navegar a otras partes de la app. Te avisaremos cuando la búsqueda haya terminado.
                    </p>
                </>
            ) : (
                 <div className="flex flex-col items-center gap-4 animate-in fade-in duration-500">
                    <CheckCircle className="w-16 h-16 text-emerald-500" />
                    <h2 className="text-2xl font-bold">¡Búsqueda Completada!</h2>
                    <p className="text-muted-foreground max-w-md">
                        La IA ha terminado de buscar prospectos para &quot;{searchQuery}&quot;. Los resultados están listos.
                    </p>
                    <Button onClick={() => router.push('/dashboard/search/results')}>
                        Ver los 2 Finalistas
                    </Button>
                </div>
            )}
        </div>
    );
}

