import type { LucideIcon } from "lucide-react";
import { cn } from "cn";

interface MetricCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  variant?: "default" | "featured";
}

/**
 * Satu angka ringkasan: label kecil di atas nilai. Ikonnya kecil dan abu di
 * samping label — angkanya yang harus paling dulu terbaca. `featured`
 * ditandai tint hijau pucat, bukan blok gelap.
 */
export function MetricCard({
  label,
  value,
  icon: Icon,
  variant = "default",
}: MetricCardProps) {
  const isFeatured = variant === "featured";

  return (
    <div
      className={cn(
        // tampilan
        "rounded-2xl border p-5",
        // keadaan
        isFeatured
          ? "border-emerald-200 bg-emerald-50"
          : "border-slate-200 bg-white",
      )}
    >
      <p
        className={cn(
          // tata letak
          "flex items-center gap-2",
          // teks
          "text-sm",
          // keadaan
          isFeatured ? "text-emerald-800" : "text-slate-500",
        )}
      >
        <Icon
          aria-hidden
          className={cn("h-4 w-4 shrink-0", isFeatured ? "text-emerald-600" : "text-slate-500")}
        />
        {label}
      </p>
      <p
        className={cn(
          // teks
          "mt-2 text-2xl font-semibold tabular-nums",
          // keadaan
          isFeatured ? "text-emerald-950" : "text-slate-900",
        )}
      >
        {value}
      </p>
    </div>
  );
}
