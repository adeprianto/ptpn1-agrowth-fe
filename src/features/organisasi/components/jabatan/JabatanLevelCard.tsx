"use client";

import { BarChart3 } from "lucide-react";
import { cn } from "cn";
import { formatNumber } from "@/lib/format";
import type { JabatanSummary } from "@/features/organisasi/model/positionTitle";

interface JabatanLevelCardProps {
  perLevel: JabatanSummary["perLevel"] | undefined;
  /** Level yang sedang difilter di tabel; null kalau tidak ada / lebih dari satu */
  activeLevel: number | null;
  onSelect: (level: number) => void;
}

/**
 * Sebaran jabatan per level BOD dalam bentuk batang mini. Klik batang untuk
 * menyaring tabel ke level itu, klik lagi untuk melepasnya.
 */
export function JabatanLevelCard({ perLevel, activeLevel, onSelect }: JabatanLevelCardProps) {
  const max = Math.max(1, ...(perLevel ?? []).map((item) => item.total));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 text-slate-900">
      <p className="flex items-center gap-2 text-sm text-slate-500">
        <BarChart3 aria-hidden className="h-4 w-4 shrink-0" />
        <span className="truncate">Sebaran Level BOD</span>
      </p>

      <div className="mt-2 flex h-15 items-end gap-1.5">
        {(perLevel ?? []).map((item) => {
          const active = activeLevel === item.level;

          return (
            <button
              key={item.level}
              type="button"
              aria-pressed={active}
              title={`${item.label}: ${formatNumber(item.total)} jabatan`}
              onClick={() => onSelect(item.level)}
              className="group flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center justify-end gap-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
            >
              <span
                className={cn(
                  "w-full rounded-sm transition-colors",
                  active
                    ? "bg-primary-600"
                    : "bg-primary-200 group-hover:bg-primary-400",
                )}
                style={{ height: `${Math.max(4, (item.total / max) * 100)}%` }}
              />
              <span
                className={cn(
                  "text-[11px] leading-none tabular-nums",
                  active ? "font-semibold text-primary-800" : "text-slate-500",
                )}
              >
                {/* "BOD-3" -> "3"; BOD dan BOC tetap utuh */}
                {item.label.replace(/^BOD-/, "")}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
