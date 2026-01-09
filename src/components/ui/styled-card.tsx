"use client";

import { cn } from "@/lib/utils";

interface StyledCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export const StyledCard = ({ children, className, ...props }: StyledCardProps) => (
  <div
    {...props}
    className={cn(
      `bg-card/60 backdrop-blur-xl 
      border border-border 
      rounded-2xl p-6 
      shadow-lg shadow-black/5
      hover:border-emerald-500/30 hover:shadow-xl hover:shadow-black/10
      transition-all duration-300 ease-out`,
      className
    )}
  >
    {children}
  </div>
);
