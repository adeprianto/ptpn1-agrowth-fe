import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { cn } from "cn";

export interface HubCardProps {
  /** Tanpa href = halamannya belum tersedia; kartu tampil redup dan tidak bisa diklik */
  href?: string;
  icon: LucideIcon;
  title: string;
  desc: string;
  stat: string;
  colorClass: string;
}

/** Kartu pintu masuk di halaman hub (Organisasi, Kategori RKAP). */
export function HubCard({
  href,
  icon: Icon,
  title,
  desc,
  stat,
  colorClass,
}: HubCardProps) {
  const isi = (
    <>
      <div className="mb-4 flex items-start justify-between">
        <div
          className={cn(
            // tata letak
            "flex h-11 w-11 items-center justify-center",
            // tampilan — warnanya dikirim pemanggil
            "rounded-xl",
            colorClass,
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
        {href && (
          <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />
        )}
      </div>

      <p className="mb-1.5 font-semibold text-slate-800">{title}</p>
      <p className="mb-4 text-sm leading-relaxed text-slate-500">{desc}</p>

      <span className="inline-block rounded-full bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-400">
        {stat}
      </span>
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
      className="group rounded-2xl border border-slate-300 bg-white p-4 transition hover:border-slate-300 hover:shadow-md"
    >
      {isi}
    </Link>
  );
}
