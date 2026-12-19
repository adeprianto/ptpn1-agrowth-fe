import { cn } from "cn";
import { formatNumber } from "@/lib/format";
import type { AngkaKonsolidasi } from "../model/budaya";

export const STICKY =
  "sticky left-0 z-10 shadow-[1px_0_0_0_var(--color-slate-200)]";
export const HEAD_CELL = "whitespace-nowrap px-3 py-3 text-xs font-medium";
export const NUM_CELL = "whitespace-nowrap px-3 py-2.5 text-right tabular-nums";

export interface KolomAngka {
  kunci: keyof AngkaKonsolidasi;
  label: string;
  tebal?: boolean;
}

export const KOLOM_KEGIATAN: KolomAngka = {
  kunci: "jumlahKegiatan",
  label: "Kegiatan",
};
export const KOLOM_LAPORAN: KolomAngka = {
  kunci: "jumlahLaporan",
  label: "Laporan Entity",
};
export const KOLOM_PESERTA: KolomAngka[] = [
  { kunci: "jumlahPeserta", label: "Peserta" },
  { kunci: "jumlahKaryawan", label: "Karyawan" },
  { kunci: "totalJam", label: "Jam Formal Learning" },
  { kunci: "totalBiaya", label: "Biaya (Rp)", tebal: true },
];

export function HeadAngka({ kolom }: { kolom: KolomAngka[] }) {
  return (
    <>
      {kolom.map((item) => (
        <th
          key={item.kunci}
          scope="col"
          className={cn(HEAD_CELL, "min-w-28 text-right")}
        >
          {item.label}
        </th>
      ))}
    </>
  );
}

export function SelAngka({
  angka,
  kolom,
  kosong = false,
}: {
  angka: AngkaKonsolidasi;
  kolom: KolomAngka[];
  kosong?: boolean;
}) {
  return (
    <>
      {kolom.map((item) => (
        <td
          key={item.kunci}
          className={cn(
            NUM_CELL,
            item.tebal && !kosong && "font-semibold text-slate-900",
          )}
        >
          {kosong ? (
            <span className="text-slate-500">-</span>
          ) : (
            formatNumber(angka[item.kunci])
          )}
        </td>
      ))}
    </>
  );
}
