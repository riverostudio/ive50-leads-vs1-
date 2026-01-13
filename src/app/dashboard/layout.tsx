
'use client';

import { SidebarProvider, Sidebar, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import React from "react";
import { UserLocationProvider } from "@/hooks/use-user-location";
import { FirebaseClientProvider, useUser } from "@/firebase";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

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
          <SidebarProvider defaultOpen={false}>
            <Sidebar collapsible="icon">
              <AppSidebar />
            </Sidebar>
            <SidebarInset className="flex flex-col min-h-svh bg-background text-foreground font-sans">
              <Header />
              <main className="flex-1 p-8 max-w-7xl w-full mx-auto relative z-10 h-full">
                {children}
              </main>
            </SidebarInset>
          </SidebarProvider>
        </UserLocationProvider>
      </AuthGuard>
    </FirebaseClientProvider>
  );
}
