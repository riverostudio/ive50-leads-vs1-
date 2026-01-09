"use client";

import React from 'react';
import { StyledCard } from '@/components/ui/styled-card';
import { cn } from '@/lib/utils';
import { Database, Zap, TrendingUp, Bot, type LucideIcon } from 'lucide-react';

const icons = {
  Database,
  Zap,
  TrendingUp,
  Bot
};

interface KpiCardProps {
  titulo: string;
  valor: string;
  icon: keyof typeof icons;
  color: 'blanco' | 'verde' | 'morado' | 'cian';
  tendencia?: string;
}

export function KpiCard({ titulo, valor, icon, color, tendencia }: KpiCardProps) {
  const Icon = icons[icon];
  
  const colores: Record<string, string> = {
    blanco: "text-zinc-300 border-zinc-700 bg-zinc-800/20",
    verde: "text-emerald-400 border-emerald-500/30 bg-emerald-500/5",
    morado: "text-purple-400 border-purple-500/30 bg-purple-500/5",
    cian: "text-cyan-400 border-cyan-500/30 bg-cyan-500/5",
  };

  return (
    <StyledCard className="relative overflow-hidden group">
      <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center border mb-3 transition-all group-hover:scale-110", colores[color])}>
        {Icon && <Icon />}
      </div>
      <div className="text-3xl font-bold text-white mb-1 tracking-tighter">{valor}</div>
      <div className="text-xs text-zinc-500 font-bold uppercase tracking-wider">{titulo}</div>
      {tendencia && (
        <div className="absolute top-4 right-4 text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded border border-emerald-500/20">
          {tendencia}
        </div>
      )}
    </StyledCard>
  );
}