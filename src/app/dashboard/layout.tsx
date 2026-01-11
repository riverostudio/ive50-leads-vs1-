
import { SidebarProvider, Sidebar, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import React from "react";
import { UserLocationProvider } from "@/hooks/use-user-location";
import { FirebaseClientProvider } from "@/firebase";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <FirebaseClientProvider>
      <UserLocationProvider>
        <SidebarProvider>
          <Sidebar>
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
    </FirebaseClientProvider>
  );
}

    