"use client";

import { cn } from "@/lib/utils";

interface StyledCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export const StyledCard = ({ children, className, ...props }: StyledCardProps) => (
  <div
    {...props}
    className={cn(
      `bg-[#0a0a0a]/80 backdrop-blur-xl 
      border border-white/5 
      rounded-2xl p-6 
      shadow-2xl shadow-black/50
      hover:border-emerald-500/30 hover:shadow-[0_0_30px_rgba(16,185,129,0.1)] hover:bg-[#111]
      transition-all duration-300 ease-out`,
      className
    )}
  >
    {children}
  </div>
);
