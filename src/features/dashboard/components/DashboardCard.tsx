import type { ReactNode } from "react";
import { cn } from "cn";

interface DashboardCardProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Tambahan class, mis. "lg:col-span-2" untuk atur lebar di grid */
  className?: string;
  /** Kontrol tambahan di kanan judul, mis. dropdown filter */
  headerAction?: ReactNode;
}

export function DashboardCard({
  title,
  subtitle,
  children,
  className = "",
  headerAction,
}: DashboardCardProps) {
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

        {headerAction && (
          <div className="flex shrink-0 items-center gap-2">{headerAction}</div>
        )}
      </div>

      {children}
    </div>
  );
}
