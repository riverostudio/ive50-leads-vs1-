import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import React from "react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen bg-background text-zinc-300 font-sans overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto relative bg-background">
        {/* Decorative background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#10b98110_1px,transparent_1px),linear-gradient(to_bottom,#10b98110_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none"></div>
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-emerald-500/5 to-transparent pointer-events-none"></div>

        <Header />
        
        <div className="p-8 max-w-7xl mx-auto relative z-10">
            {children}
        </div>
      </main>
    </div>
  );
}
