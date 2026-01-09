"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideProps } from "lucide-react";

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
    <Link href={href} passHref>
      <button
        className={`
          w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-medium transition-all duration-300 group relative
          ${activo
            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.1)]'
            : 'text-zinc-500 hover:bg-white/5 hover:text-white border border-transparent hover:border-white/5'
          }
        `}
      >
        <span className={`transition-transform duration-300 ${activo ? 'scale-110' : 'group-hover:scale-110'}`}>
          <Icon size={20} strokeWidth={activo ? 2.5 : 2} />
        </span>
        <span className="hidden lg:block">{label}</span>
        {badge && (
          <span className="hidden lg:block absolute right-3 text-[9px] bg-emerald-500 text-black font-bold px-1.5 py-0.5 rounded shadow-[0_0_10px_emerald]">
            {badge}
          </span>
        )}
        {activo && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-500 rounded-r-full shadow-[0_0_10px_emerald]"></div>}
      </button>
    </Link>
  );
}
