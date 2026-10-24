import type { ReactNode } from "react";
import { cn } from "cn";

export type BadgeTone = "slate" | "emerald" | "amber" | "blue" | "rose" | "violet";

export type BadgeVariant = "soft" | "solid" | "outline";

const toneClass: Record<BadgeVariant, Record<BadgeTone, string>> = {
  soft: {
    slate: "bg-slate-100 text-slate-600",
    emerald: "bg-primary-100 text-primary-700",
    amber: "bg-secondary-100 text-secondary-700",
    blue: "bg-tertiary-100 text-tertiary-700",
    rose: "bg-rose-100 text-rose-700",
    violet: "bg-violet-100 text-violet-700",
  },
  solid: {
    slate: "bg-slate-600 text-white",
    emerald: "bg-primary-700 text-white",
    amber: "bg-secondary-300 text-secondary-950", // emas logo, teks gelap supaya terbaca
    blue: "bg-tertiary-700 text-white",
    rose: "bg-rose-600 text-white",
    violet: "bg-violet-600 text-white",
  },
  outline: {
    slate: "border border-slate-300 text-slate-600",
    emerald: "border border-primary-300 text-primary-700",
    amber: "border border-secondary-300 text-secondary-700",
    blue: "border border-tertiary-300 text-tertiary-700",
    rose: "border border-rose-300 text-rose-700",
    violet: "border border-violet-300 text-violet-700",
  },
};

interface BadgeProps {
  tone?: BadgeTone;
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

/**
 * Label kecil berbentuk pil. Komponen ini hanya tahu WARNA dan ISI —
 * pemetaan "status apa memakai tone apa" jadi urusan masing-masing fitur.
 *
 * @example
 * <Badge tone="emerald">{unit.jumlahKaryawan} Karyawan</Badge>
 */
export function Badge({
  tone = "slate",
  variant = "soft",
  children,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        // tata letak
        "inline-flex shrink-0 items-center",
        // tampilan
        "rounded-full px-3 py-1",
        // teks
        "whitespace-nowrap text-xs font-medium",
        // warna mengikuti tone + variant
        toneClass[variant][tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
