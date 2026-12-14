import type { ReactNode } from "react";
import { formatNumber } from "@/lib/format";
import {
  AMBANG_SELISIH_PERSEN,
  formatPersen,
  formatSelisih,
  Perbandingan,
  teksPerbandingan,
} from "../model/perbandingan";
import { Badge } from "@/components/ui";
import { cn } from "cn";

export const STICKY =
  "sticky left-0 z-10 shadow-[1px_0_0_0_var(--color-slate-200)]";
export const HEAD_CELL = "whitespace-nowrap px-3 py-3 text-xs font-medium";
export const NUM_CELL = "whitespace-nowrap px-3 py-2.5 text-right tabular-nums";

export function Angka({ value }: { value: number | null }) {
  return value === null ? (
    <span className="text-slate-300">-</span>
  ) : (
    <>{formatNumber(value)}</>
  );
}

export function SelisihCell({
  perbandingan,
  className,
}: {
  perbandingan: Perbandingan;
  className?: string;
}) {
  if (perbandingan.status === "kosong") {
    return (
      <td className={cn(NUM_CELL, className)}>
        <span className="text-slate-300">-</span>
      </td>
    );
  }

  if (perbandingan.status === "baru") {
    return (
      <td className={cn(NUM_CELL, className)} title="Tahun lalu dianggarkan 0">
        <Badge tone="blue">Baru</Badge>
      </td>
    );
  }
  return (
    <td
      className={cn(
        NUM_CELL,
        className,
        perbandingan.mencolok && "bg-amber-100 text-amber-950",
      )}
      title={
        perbandingan.mencolok
          ? `Selisih ${AMBANG_SELISIH_PERSEN}% atau lebih, periksa kemungkinan salah input`
          : undefined
      }
    >
      <span className="block">{formatSelisih(perbandingan.selisih)}</span>
      <span className="block text-xs opacity-75">
        {formatPersen(perbandingan.persen)}
      </span>
    </td>
  );
}

export function BarisPerbandingan({
  sekarang,
  lalu,
  tahunLalu,
}: {
  sekarang: number | null;
  lalu: number | null;
  tahunLalu: number;
}) {
  const { teks, mencolok } = teksPerbandingan(sekarang, lalu, tahunLalu);

  return (
    <p
      className={cn(
        "-mx-1.5 rounded-md px-1.5 py-0.5 text-xs tabular-nums",
        mencolok ? "bg-amber-100 text-amber-950" : "text-slate-600",
      )}
    >
      {teks}
    </p>
  );
}

export function KeteranganTabel({
  bandingkan,
  tahunLalu,
  children,
}: {
  bandingkan: boolean;
  tahunLalu: number;
  /** Butir tambahan, mis. arti sel kuning di tabel isian */
  children?: ReactNode;
}) {
  return (
    <ul className="mt-3 space-y-0.5 text-xs text-slate-500">
      <li>
        &quot;-&quot; berarti belum diisi; 0 berarti sengaja dianggarkan nol.
      </li>
      {children}
      {bandingkan && (
        <li>
          ▲ / ▼ adalah selisih total setahun dengan anggaran {tahunLalu}.{" "}
          <span className="rounded bg-amber-100 px-1 text-amber-950">
            Latar kuning
          </span>{" "}
          = selisih {AMBANG_SELISIH_PERSEN}% atau lebih, periksa kemungkinan
          salah input. &quot;Baru&quot; = tahun lalu dianggarkan 0.
        </li>
      )}
    </ul>
  );
}
