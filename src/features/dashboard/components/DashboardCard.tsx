"use client";

import { useState, type ReactNode } from "react";
import { MoreVertical } from "lucide-react";
import { cn } from "cn";

export interface DashboardCardMenuItem {
  label: string;
  onClick?: () => void;
}

interface DashboardCardProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Tambahan class, mis. "lg:col-span-2" untuk atur lebar di grid */
  className?: string;
  /**
   * Aksi menu titik-tiga. Hanya item yang punya `onClick` yang tampil; tanpa
   * item seperti itu tombol menunya tidak dirender sama sekali, supaya tidak
   * ada menu yang terlihat bisa diklik padahal tidak melakukan apa-apa.
   */
  menuItems?: DashboardCardMenuItem[];
  /** Kontrol tambahan di kanan judul, mis. dropdown filter */
  headerAction?: ReactNode;
}

export function DashboardCard({
  title,
  subtitle,
  children,
  className = "",
  menuItems = [],
  headerAction,
}: DashboardCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const actions = menuItems.filter((item) => item.onClick);

  return (
    <div
      className={cn(
        // tampilan
        "rounded-2xl border border-slate-200 bg-white p-5",
        className,
      )}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
          )}
        </div>

        <div className="relative flex shrink-0 items-center gap-2">
          {headerAction}
          {actions.length > 0 && (
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Menu kartu"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          )}

          {menuOpen && actions.length > 0 && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-full z-20 mt-1 w-40 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                {actions.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      item.onClick?.();
                      setMenuOpen(false);
                    }}
                    className="block w-full rounded-lg px-3 py-1.5 text-left text-xs text-slate-600 hover:bg-slate-50"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {children}
    </div>
  );
}
