"use client";

import { useMemo } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { pesertaDetailHref } from "@/features/pegawai/model/pegawai";
import {
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  NUMBER_CELL_CLASS,
  rowNumberColumn,
} from "@/components/shared/data-table";
import { Badge, CurrencyInput } from "@/components/ui";
import { formatRupiah, orDash } from "@/lib/format";
import {
  learningCostShare,
  participantTotalCost,
  totalTransportCost,
  type BiayaPesertaField,
  type JenisBiayaPelatihan,
  type Peserta,
} from "../model/laporan";

const col = createDataTableColumnHelper<Peserta>();

interface PesertaBiayaTableProps {
  peserta: Peserta[];
  /** Cara biaya pelatihan diisi di form */
  jenisBiaya: JenisBiayaPelatihan;
  /** Nominal biaya pelatihan dari form: per peserta, atau total per kegiatan */
  biayaPelatihan: number;
  /** Ubah satu kolom biaya milik satu peserta (tidak dipakai saat `readOnly`) */
  onCostChange?: (pegawaiId: string, field: BiayaPesertaField, nilai: number) => void;
  /** Keluarkan peserta dari daftar (tidak dipakai saat `readOnly`) */
  onRemove?: (pegawaiId: string) => void;
  disabled?: boolean;
  /** Hanya tampil (halaman detail): biaya berupa teks dan tanpa tombol hapus */
  readOnly?: boolean;
  /** Biaya pelatihan per orang belum final (dibagi ulang backend saat disimpan): ditandai "±" */
  biayaPerkiraan?: boolean;
}

/** Tanda "±" di depan nominal untuk biaya yang belum final */
const kiraan = (aktif: boolean, teks: string) => (aktif ? `± ${teks}` : teks);

/**
 * Tabel peserta terpilih beserta rincian biayanya. Biaya perjalanan dinas
 * (transport, per diem, penginapan) diisi langsung di tabel, per peserta.
 *
 * Catatan: `onCostChange` dan `onRemove` harus beridentitas tetap (useCallback).
 * Kalau berubah tiap render, kolom ikut dibuat ulang dan kotak isian
 * kehilangan fokus setiap kali satu angka diketik.
 */
export function PesertaBiayaTable({
  peserta,
  jenisBiaya,
  biayaPelatihan,
  onCostChange,
  onRemove,
  disabled = false,
  readOnly = false,
  biayaPerkiraan = false,
}: PesertaBiayaTableProps) {
  const jumlahPeserta = peserta.length;

  const config = useMemo(() => {
    /** Bagian biaya pelatihan peserta di baris ke-`index` (urutan data, bukan urutan tampil). */
    const biayaPelatihanOf = (index: number) =>
      learningCostShare(jenisBiaya, biayaPelatihan, jumlahPeserta, index);

    /** Kolom kotak isian rupiah untuk satu jenis biaya perjalanan dinas. */
    const costColumn = (field: BiayaPesertaField, header: string) =>
      col.accessor(field, {
        id: field,
        header,
        enableSorting: false,
        meta: readOnly
          ? { align: "right", nowrap: true, cellClassName: NUMBER_CELL_CLASS }
          : { width: "min-w-40" },
        cell: ({ row }) =>
          readOnly ? (
            formatRupiah(row.original[field])
          ) : (
          <CurrencyInput
            aria-label={`${header} ${row.original.nama}`}
            // biaya disimpan sebagai angka; 0 ditampilkan sebagai kotak kosong
            value={row.original[field] ? String(row.original[field]) : ""}
            placeholder="0"
            disabled={disabled}
            onValueChange={(digits) => onCostChange?.(row.original.pegawaiId, field, Number(digits))}
          />
        ),
      });

    return defineTableConfig<Peserta>({
      getRowId: (row) => row.pegawaiId,
      tableClassName: "min-w-360",
      density: "compact",
      showToolbar: false,
      emptyMessage: readOnly
        ? "Laporan ini tidak memiliki peserta."
        : "Belum ada peserta. Centang karyawan di tabel di atas.",
      columns: col.columns([
        rowNumberColumn<Peserta>(1),
        col.accessor("nik", {
          header: "NIK",
          meta: { nowrap: true, cellClassName: "font-mono text-xs text-slate-700" },
        }),
        col.accessor("nama", {
          header: "Nama Peserta",
          meta: { cellClassName: "font-medium text-slate-800" },
          cell: ({ row }) => (
            <span className="flex flex-wrap items-center gap-2">
              <NamaPeserta peserta={row.original} tabBaru={!readOnly} />
              {/* peserta hasil upload yang belum ada di data karyawan */}
              {row.original.belumTerdaftar && (
                <Badge tone="amber" className="px-2 py-0.5">
                  Belum terdaftar
                </Badge>
              )}
            </span>
          ),
        }),
        col.accessor("regional", {
          header: "Regional",
          meta: { nowrap: true, cellClassName: "text-slate-700" },
        }),
        col.accessor("penempatan", {
          header: "Entity / Unit",
          meta: { cellClassName: "text-slate-700" },
        }),
        col.accessor((row) => row.jabatan ?? "", {
          id: "jabatan",
          header: "Jabatan",
          meta: { cellClassName: "text-slate-700" },
          cell: ({ getValue }) => orDash(getValue() as string),
        }),
        col.display({
          id: "biayaPelatihan",
          header: biayaPerkiraan ? "Biaya Pelatihan (perkiraan)" : "Biaya Pelatihan",
          meta: { align: "right", nowrap: true, cellClassName: "text-slate-700" },
          cell: ({ row }) => kiraan(biayaPerkiraan, formatRupiah(biayaPelatihanOf(row.index))),
        }),
        costColumn("biayaTransport", "Transport"),
        costColumn("biayaPerDiem", "Per Diem"),
        costColumn("biayaPenginapan", "Penginapan"),
        // Kolom hasil hitungan sengaja memakai `col.display` (bukan `col.accessor`):
        // nilai accessor disimpan tabel per baris dan tidak dihitung ulang saat
        // `biayaPelatihan` dari form berubah, sedangkan display selalu dihitung
        // ulang setiap kali tabel tampil.
        col.display({
          id: "totalTransport",
          header: "Total Biaya Transport",
          meta: { align: "right", nowrap: true, cellClassName: "text-slate-700" },
          cell: ({ row }) => formatRupiah(totalTransportCost(row.original)),
        }),
        col.display({
          id: "total",
          header: biayaPerkiraan ? "Total Biaya (perkiraan)" : "Total Biaya",
          meta: { align: "right", nowrap: true, cellClassName: "font-semibold text-slate-800" },
          cell: ({ row }) =>
            kiraan(biayaPerkiraan, formatRupiah(participantTotalCost(row.original, biayaPelatihanOf(row.index)))),
        }),
        // tombol keluarkan peserta hanya ada di form, bukan di halaman detail
        ...(readOnly
          ? []
          : [
              col.display({
                id: "hapus",
                header: "",
                meta: { align: "right", width: "w-12" },
                cell: ({ row }) => (
                  <button
                    type="button"
                    aria-label={`Keluarkan ${row.original.nama} dari peserta`}
                    disabled={disabled}
                    onClick={() => onRemove?.(row.original.pegawaiId)}
                    className="rounded-lg p-1.5 text-slate-500 pointer-coarse:min-h-11 pointer-coarse:min-w-11 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ),
              }),
            ]),
      ]),
    });
  }, [jenisBiaya, biayaPelatihan, jumlahPeserta, onCostChange, onRemove, disabled, readOnly, biayaPerkiraan]);

  const totalSemua = peserta.reduce(
    (jumlah, item, index) =>
      jumlah +
      participantTotalCost(item, learningCostShare(jenisBiaya, biayaPelatihan, jumlahPeserta, index)),
    0,
  );

  return (
    <div className="space-y-3">
      <DataTable config={config} data={peserta} />

      <div className="flex items-center justify-end gap-3 rounded-xl bg-primary-50 px-4 py-3 text-sm">
        <span className="text-slate-600">
          Total biaya seluruh peserta{biayaPerkiraan ? " (perkiraan)" : ""}
        </span>
        <span className="text-base font-bold text-primary-800">{kiraan(biayaPerkiraan, formatRupiah(totalSemua))}</span>
      </div>
    </div>
  );
}

/**
 * Nama bertaut ke halaman riwayat pelatihannya: detail pegawai, atau detail
 * peserta belum terdaftar. Di form, dibuka di tab baru supaya isian laporan
 * tidak hilang.
 */
function NamaPeserta({ peserta, tabBaru }: { peserta: Peserta; tabBaru: boolean }) {
  // peserta belum terdaftar memakai pegawaiId buatan "belum-terdaftar-{id}"
  const href = pesertaDetailHref({
    pegawaiId: peserta.belumTerdaftar ? null : peserta.pegawaiId,
    belumTerdaftarId: peserta.belumTerdaftarId,
  });
  if (!href) return <>{peserta.nama}</>;

  return (
    <Link href={href} target={tabBaru ? "_blank" : undefined} className="hover:text-primary-700 hover:underline">
      {peserta.nama}
    </Link>
  );
}
