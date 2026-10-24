import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "cn";

interface PageMessageProps {
  icon: LucideIcon;
  /** Warna ikon: rose untuk error, slate untuk hal netral seperti 404 */
  tone?: "rose" | "slate";
  title: string;
  description: string;
  /** Tombol jalan keluar, mis. Coba lagi / Kembali ke Dashboard */
  actions: ReactNode;
  /** Teks kecil di bawah tombol, mis. kode referensi error */
  footnote?: ReactNode;
  className?: string;
}

/**
 * Pesan satu halaman penuh untuk keadaan yang menggantikan isi halaman:
 * error tak terduga dan halaman tidak ditemukan.
 */
export function PageMessage({
  icon: Icon,
  tone = "slate",
  title,
  description,
  actions,
  footnote,
  className,
}: PageMessageProps) {
  return (
    <div
      className={cn(
        // tata letak
        "mx-auto flex max-w-lg flex-col items-center gap-3",
        // tampilan
        "rounded-xl border border-slate-200 bg-white px-6 py-10 shadow-sm",
        // teks
        "text-center",
        className,
      )}
    >
      <span
        className={cn(
          "flex h-12 w-12 items-center justify-center rounded-full",
          tone === "rose" ? "bg-rose-50 text-rose-500" : "bg-slate-100 text-slate-500",
        )}
      >
        <Icon className="h-6 w-6" />
      </span>
      <h1 className="text-lg font-semibold text-slate-800">{title}</h1>
      <p className="text-sm leading-relaxed text-slate-500">{description}</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">{actions}</div>
      {footnote && <p className="mt-1 text-xs text-slate-400">{footnote}</p>}
    </div>
  );
}
