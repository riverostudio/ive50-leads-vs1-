"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Zap, User, Lock, ArrowRight } from "lucide-react";

export const LoginForm = () => {
  const router = useRouter();

  const handleLogin = () => {
    // In a real app, you'd have authentication logic here.
    // For this demo, we'll just navigate to the dashboard.
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-500/10 via-background to-background"></div>
      
      <div className="w-full max-w-md relative z-10 animate-in fade-in zoom-in duration-500">
        <div className="bg-card/80 border border-border rounded-3xl p-8 shadow-2xl shadow-zinc-900/10 backdrop-blur-md">
          <div className="flex flex-col items-center mb-8">
            <div className="w-20 h-20 bg-emerald-500/10 rounded-2xl flex items-center justify-center border border-emerald-500/20 mb-4 shadow-lg shadow-emerald-500/20 animate-pulse">
              <Zap className="w-10 h-10 text-emerald-500" />
            </div>
            <h1 className="text-3xl font-bold text-foreground tracking-tight">Hive<span className="text-emerald-500">50</span></h1>
            <p className="text-muted-foreground text-sm mt-2">Sistema de Inteligencia Comercial</p>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); handleLogin(); }} className="space-y-4">
            <div className="group">
              <label className="text-xs font-bold text-emerald-500 ml-1 mb-1 block uppercase">Credencial ID</label>
              <div className="relative">
                <User className="absolute left-4 top-3.5 w-4 h-4 text-zinc-400 group-focus-within:text-emerald-500 transition-colors" />
                <input type="email" defaultValue="admin@hive50.ai" className="w-full bg-secondary/50 border border-border rounded-xl py-3 pl-11 pr-4 text-foreground focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all placeholder:text-zinc-500" />
              </div>
            </div>
            <div className="group">
              <label className="text-xs font-bold text-emerald-500 ml-1 mb-1 block uppercase">Llave de Acceso</label>
              <div className="relative">
                <Lock className="absolute left-4 top-3.5 w-4 h-4 text-zinc-400 group-focus-within:text-emerald-500 transition-colors" />
                <input type="password" defaultValue="password" className="w-full bg-secondary/50 border border-border rounded-xl py-3 pl-11 pr-4 text-foreground focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all placeholder:text-zinc-500" />
              </div>
            </div>
            
            <button type="submit" className="w-full mt-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/40 flex justify-center items-center gap-2 group">
              <span>Acceder al Sistema</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </form>
        </div>
        <div className="text-center mt-6 text-[10px] text-zinc-500 font-mono">
          SECURE CONNECTION • ENCRYPTED END-TO-END
        </div>
      </div>
    </div>
  );
};
