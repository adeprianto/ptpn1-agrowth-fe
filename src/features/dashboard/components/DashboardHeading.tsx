import type { ReactNode } from "react";
import { GraduationCap } from "lucide-react";

interface DashboardHeadingProps {
  systemName: string;
  description: string;
  /** Konteks data di bawah deskripsi, mis. tahun anggaran */
  meta?: string;
  /** Kontrol di kanan atas, mis. pilihan tahun */
  action?: ReactNode;
}

/**
 * Panel hijau merek jadi satu-satunya titik fokus di atas dashboard eksekutif;
 * sengaja tanpa dekorasi lain supaya mata langsung turun ke angka.
 */
export function DashboardHeading({
  systemName,
  description,
  meta,
  action,
}: DashboardHeadingProps) {
  return (
    <div className="rounded-2xl bg-linear-to-br from-primary-950 via-primary-900 to-primary-700 px-6 py-7 text-white">
      <div className="flex items-start gap-4">
        <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/10 sm:flex">
          <GraduationCap aria-hidden className="h-7 w-7 text-primary-200" />
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {systemName}
          </h1>
          <p className="mt-2 text-sm text-primary-100">{description}</p>
          {meta && <p className="mt-3 text-xs text-primary-100">{meta}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </div>
  );
}
