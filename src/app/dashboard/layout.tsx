'use client';

import { SidebarProvider, Sidebar } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import React from "react";
import { UserLocationProvider } from "@/hooks/use-user-location";
import { FirebaseClientProvider, useUser } from "@/firebase";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { SearchProvider } from "@/hooks/use-search-store";
import { TaskManagerProvider } from "@/hooks/use-task-manager";
import { TaskCompletionDialog } from "@/components/layout/task-completion-dialog";
import Link from "next/link";

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  React.useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/');
    }
  }, [user, isUserLoading, router]);

  if (isUserLoading || !user) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return <>{children}</>;
}


export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <FirebaseClientProvider>
      <AuthGuard>
        <UserLocationProvider>
          <TaskManagerProvider>
            <SearchProvider>
              <SidebarProvider defaultOpen={false}>
                <Sidebar collapsible="icon">
                  <AppSidebar />
                </Sidebar>
                <div className={cn(
                  "flex flex-1 flex-col min-h-svh bg-background text-foreground font-sans transition-all duration-300 ease-in-out",
                  "group-data-[state=expanded]/sidebar-wrapper:md:ml-64",
                  "group-data-[state=collapsed]/sidebar-wrapper:md:ml-12"
                )}>
                  <Header />
                  <main className="flex-1 flex flex-col relative z-10 w-full">
                    {children}
                  </main>
                  <footer className="p-4 text-center text-xs text-muted-foreground">
                    © 2026{' '}
                    <Link
                      href="https://studio--studio-6111296045-39348.us-central1.hosted.app/aplicaciones"
                      target="_blank"
                      className="font-semibold text-foreground hover:text-primary transition-colors"
                    >
                      Rivero Studio Lab
                    </Link>{' '}
                    · Creado por Rivero Studio
                  </footer>
                  <TaskCompletionDialog />
                </div>
              </SidebarProvider>
            </SearchProvider>
          </TaskManagerProvider>
        </UserLocationProvider>
      </AuthGuard>
    </FirebaseClientProvider>
  );
}
