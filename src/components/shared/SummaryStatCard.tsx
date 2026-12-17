import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "cn";

interface SummaryStatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  /** Keterangan singkat cara menghitungnya, mis. "Satu orang dihitung sekali" */
  hint?: string;
  /** Penanda kartu yang sedang dipilih, mis. metrik aktif */
  highlighted?: boolean;
  /**
   * Jadikan kartu tombol, mis. pintasan filter tabel di bawahnya.
   * `highlighted` sekaligus jadi status tekannya (`aria-pressed`).
   */
  onClick?: () => void;
  /** Baris tambahan di bawah hint, mis. perbandingan dengan tahun lalu */
  footer?: ReactNode;
  /** Ganti nilai dengan skeleton, supaya "sedang dimuat" tidak terbaca sebagai "kosong" */
  loading?: boolean;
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
  onClick,
  footer,
  loading = false,
}: SummaryStatCardProps) {
  const className = cn(
    // tampilan
    "rounded-xl border p-4 transition-colors",
    // keadaan
    highlighted
      ? "border-primary-300 bg-primary-50 text-primary-950"
      : "border-slate-200 bg-white text-slate-900",
    onClick && [
      "w-full cursor-pointer text-left",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40",
      !highlighted && "hover:border-primary-200 hover:bg-slate-50",
    ],
  );

  const content = (
    <>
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
      {loading ? (
        <div role="status" className="mt-1.5 flex h-8 items-center">
          <Skeleton className="h-6 w-20" />
          <span className="sr-only">Memuat {label}</span>
        </div>
      ) : (
        <p className="mt-1.5 text-2xl font-semibold tabular-nums">{value}</p>
      )}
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
      {footer && <div className="mt-2">{footer}</div>}
    </>
  );

  if (onClick) {
    return (
      <button type="button" aria-pressed={highlighted} className={className} onClick={onClick}>
        {content}
      </button>
    );
  }

  return <div className={className}>{content}</div>;
}
