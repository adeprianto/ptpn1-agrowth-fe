import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "cn";

export interface HubCardProps {
  /** Tanpa href = halamannya belum tersedia; kartu tampil redup dan tidak bisa diklik */
  href?: string;
  icon: LucideIcon;
  title: string;
  desc: string;
  /** null = angkanya sedang dimuat (tampil skeleton) */
  stat: string | null;
  /**
   * Warna kotak ikon, mis. "bg-primary-100 text-primary-700". Pakai tint
   * tiga warna tema (primary/secondary/tertiary) atau slate.
   */
  colorClass: string;
  /** Level heading judul kartu; 3 kalau kartunya berada di bawah judul bagian (h2) */
  headingLevel?: 2 | 3;
}

/** Kartu pintu masuk di halaman hub (Organisasi, Kategori RKAP). */
export function HubCard({
  href,
  icon: Icon,
  title,
  desc,
  stat,
  colorClass,
  headingLevel = 2,
}: HubCardProps) {
  const Heading = headingLevel === 3 ? "h3" : "h2";
  const isi = (
    <>
      <div className="mb-4 flex items-start justify-between">
        <div
          className={cn(
            // tata letak
            "flex h-11 w-11 items-center justify-center",
            // tampilan: warnanya dikirim pemanggil
            "rounded-xl",
            colorClass,
          )}
        >
          <Icon aria-hidden className="h-5 w-5" />
        </div>
        {href && (
          <ArrowRight
            aria-hidden
            className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500"
          />
        )}
      </div>

      <Heading className="mb-1.5 text-base font-semibold text-slate-900">{title}</Heading>
      <p className="mb-4 text-sm leading-relaxed text-slate-500">{desc}</p>

      {stat === null ? (
        <div role="status" className="inline-block">
          <Skeleton className="h-6 w-40 rounded-full" />
          <span className="sr-only">Memuat angka {title}</span>
        </div>
      ) : (
        <span className="inline-block rounded-full bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-500">
          {stat}
        </span>
      )}
    </>
  );

  if (!href) {
    return (
      <div
        aria-disabled="true"
        className="rounded-2xl border border-dashed border-slate-300 bg-white p-4 opacity-70"
      >
        {isi}
      </div>
    );
  }

  return (
    <Link
      href={href}
      className="group rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 hover:bg-slate-50"
    >
      {isi}
    </Link>
  );
}
