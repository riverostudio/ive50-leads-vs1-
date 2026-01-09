import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import React from "react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen bg-secondary/40 text-foreground font-sans overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto relative bg-background">
        <Header />
        
        <div className="p-8 max-w-7xl mx-auto relative z-10">
            {children}
        </div>
      </main>
    </div>
  );
}
