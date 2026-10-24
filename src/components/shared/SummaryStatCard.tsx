import type { LucideIcon } from "lucide-react";
import { cn } from "cn";

interface SummaryStatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  /** Keterangan singkat cara menghitungnya, mis. "Satu orang dihitung sekali" */
  hint?: string;
  /** Penanda kartu yang sedang dipilih, mis. metrik aktif */
  highlighted?: boolean;
}

/**
 * Angka ringkasan di atas tabel daftar. Label (dengan ikon kecil abu) di atas
 * nilai; kartu terpilih ditandai tint hijau pucat dan garis tepi hijau.
 */
export function SummaryStatCard({
  label,
  value,
  icon: Icon,
  hint,
  highlighted = false,
}: SummaryStatCardProps) {
  return (
    <div
      className={cn(
        // tampilan
        "rounded-xl border p-4 transition-colors",
        // keadaan
        highlighted
          ? "border-primary-300 bg-primary-50 text-primary-950"
          : "border-slate-200 bg-white text-slate-900",
      )}
    >
      <p
        className={cn(
          // tata letak
          "flex min-w-0 items-center gap-2",
          // teks
          "text-sm",
          // keadaan
          highlighted ? "text-primary-800" : "text-slate-500",
        )}
      >
        <Icon
          aria-hidden
          className={cn("h-4 w-4 shrink-0", highlighted ? "text-primary-600" : "text-slate-500")}
        />
        <span className="truncate">{label}</span>
      </p>
      <p className="mt-1.5 text-2xl font-semibold tabular-nums">{value}</p>
      {hint && (
        <p
          className={cn(
            "mt-0.5 truncate text-xs",
            highlighted ? "text-primary-800" : "text-slate-500",
          )}
        >
          {hint}
        </p>
      )}
    </div>
  );
}
