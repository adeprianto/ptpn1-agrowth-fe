import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { cn } from "cn";

interface HubEntryCardProps {
  href: string;
  icon: LucideIcon;
  title: string;
  desc: string;
  /** Warna kotak ikon, sama seperti `HubCard`, mis. "bg-primary-100 text-primary-700" */
  colorClass: string;
  /** Teks tautan di kaki kartu */
  linkLabel: string;
  children?: ReactNode;
}

/**
 * Kartu pintu masuk hub Onboarding. Kepalanya sama dengan `HubCard`
 * (Organisasi, PSDM), tapi badannya berisi ringkasan data; tautan di kaki
 * kartu menempel di bawah supaya dua kartu sebaris tetap sejajar.
 */
export function HubEntryCard({
  href,
  icon: Icon,
  title,
  desc,
  colorClass,
  linkLabel,
  children,
}: HubEntryCardProps) {
  return (
    <Link
      href={href}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <div
          className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", colorClass)}
        >
          <Icon aria-hidden className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-slate-900">{title}</p>
          <p className="mt-0.5 text-sm leading-relaxed text-slate-500">{desc}</p>
        </div>
      </div>

      {children && <div className="mt-5">{children}</div>}

      <span className="mt-auto flex items-center gap-1.5 pt-5 text-sm font-medium text-primary-700">
        {linkLabel}
        <ArrowRight aria-hidden className="h-4 w-4 transition group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
