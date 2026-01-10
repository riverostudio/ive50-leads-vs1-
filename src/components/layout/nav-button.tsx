"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideProps } from "lucide-react";
import { SidebarMenuButton } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

interface NavButtonProps {
  href: string;
  icon: React.ForwardRefExoticComponent<Omit<LucideProps, "ref"> & React.RefAttributes<SVGSVGElement>>;
  label: string;
  badge?: string;
}

export function NavButton({ href, icon: Icon, label, badge }: NavButtonProps) {
  const pathname = usePathname();
  const activo = pathname === href;

  return (
    <Link href={href} passHref legacyBehavior>
      <SidebarMenuButton
        asChild
        isActive={activo}
        className={cn(
            "group relative justify-start transition-all duration-300",
            activo 
                ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-lg shadow-emerald-500/10' 
                : 'text-zinc-500 hover:bg-black/5 hover:text-foreground border border-transparent'
        )}
        tooltip={{
          children: label,
          className: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
        }}
      >
        <a>
          <span className={`transition-transform duration-300 ${activo ? 'scale-110' : 'group-hover:scale-110'}`}>
            <Icon size={20} strokeWidth={activo ? 2.5 : 2} />
          </span>
          <span>{label}</span>
          {badge && (
            <span className="absolute right-3 text-[9px] bg-emerald-500 text-white font-bold px-1.5 py-0.5 rounded shadow-lg shadow-emerald-500/50 group-data-[collapsible=icon]:hidden">
              {badge}
            </span>
          )}
          {activo && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_10px_theme(colors.emerald.500)]"></div>}
        </a>
      </SidebarMenuButton>
    </Link>
  );
}
