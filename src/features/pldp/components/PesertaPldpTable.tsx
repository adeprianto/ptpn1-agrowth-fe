"use client";

import { useMemo } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import {
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  rowNumberColumn,
} from "@/components/shared/data-table";
import { Badge } from "@/components/ui";
import { orDash } from "@/lib/format";
import { pesertaDetailHref } from "@/features/pegawai/model/pegawai";
import { dataLengkap, type PesertaPldp } from "../model/pldp";

const col = createDataTableColumnHelper<PesertaPldp>();

interface PesertaPldpTableProps {
  peserta: PesertaPldp[];
  /**
   * Keluarkan peserta dari daftar (hanya di form). Harus beridentitas tetap
   * (useCallback) supaya kolom tabel tidak dibuat ulang setiap render.
   */
  onRemove?: (nik: string) => void;
  disabled?: boolean;
}

/**
 * Daftar peserta satu angkatan. Jabatan dan penempatan yang tampil adalah
 * posisi peserta saat ini menurut data karyawan, bukan saat mengikuti PLDP.
 */
export function PesertaPldpTable({ peserta, onRemove, disabled = false }: PesertaPldpTableProps) {
  const config = useMemo(
    () =>
      defineTableConfig<PesertaPldp>({
        getRowId: (row) => row.nik,
        tableClassName: "min-w-240",
        density: "compact",
        emptyMessage: onRemove
          ? "Belum ada peserta. Pilih karyawan di tabel, unggah dari Excel, atau isi manual."
          : "Angkatan ini belum memiliki peserta.",
        columns: col.columns([
          rowNumberColumn<PesertaPldp>(1),
          col.accessor("nik", {
            header: "NIK",
            meta: {
              search: { placeholder: "Cari NIK..." },
              nowrap: true,
              cellClassName: "font-mono text-xs text-slate-700",
            },
          }),
          col.accessor((row) => row.nama ?? "", {
            id: "nama",
            header: "Nama Peserta",
            meta: { search: { placeholder: "Cari nama..." }, width: "min-w-56" },
            // di form, tautan dibuka di tab baru supaya isian form tidak hilang
            cell: ({ row }) => <NamaPeserta peserta={row.original} tabBaru={Boolean(onRemove)} />,
          }),
          col.accessor((row) => row.jabatan ?? "", {
            id: "jabatan",
            header: "Jabatan Saat Ini",
            meta: { cellClassName: "text-slate-700" },
            cell: ({ getValue }) => orDash(getValue() as string),
          }),
          col.accessor("levelBod", {
            header: "Level",
            meta: { nowrap: true, cellClassName: "text-slate-700" },
          }),
          col.accessor("regional", {
            header: "Regional",
            meta: { nowrap: true, cellClassName: "text-slate-700" },
          }),
          col.accessor("unit", {
            header: "Entity / Unit",
            meta: { cellClassName: "text-slate-700" },
          }),
          ...(onRemove
            ? [
                col.display({
                  id: "hapus",
                  header: "",
                  meta: { align: "right", width: "w-12" },
                  cell: ({ row }) => (
                    <button
                      type="button"
                      aria-label={`Keluarkan ${row.original.nama ?? row.original.nik} dari peserta`}
                      disabled={disabled}
                      onClick={() => onRemove(row.original.nik)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ),
                }),
              ]
            : []),
        ]),
      }),
    [onRemove, disabled],
  );

  return <DataTable config={config} data={peserta} />;
}

/**
 * Nama bertaut ke halaman riwayat pelatihannya: detail pegawai, atau detail
 * peserta belum terdaftar (yang belum tersimpan belum punya halaman). Peserta
 * belum terdaftar diberi penanda; "belum lengkap" kalau nama, level BOD, atau
 * regionalnya masih kosong.
 */
function NamaPeserta({ peserta, tabBaru }: { peserta: PesertaPldp; tabBaru: boolean }) {
  const href = pesertaDetailHref({
    pegawaiId: peserta.pegawaiId,
    belumTerdaftarId: peserta.belumTerdaftar?.id,
  });
  const label = peserta.nama ? (
    <span className="font-medium text-slate-800">{peserta.nama}</span>
  ) : (
    <span className="italic text-slate-500">Nama belum diisi</span>
  );
  const nama = href ? (
    <Link
      href={href}
      target={tabBaru ? "_blank" : undefined}
      className="hover:text-primary-700 hover:underline [&>span]:hover:text-primary-700"
    >
      {label}
    </Link>
  ) : (
    label
  );

  if (peserta.pegawaiId) return nama;

  const lengkap = peserta.belumTerdaftar !== null && dataLengkap(peserta.belumTerdaftar);

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {nama}
      <Badge tone={lengkap ? "blue" : "amber"}>
        {lengkap ? "Belum terdaftar" : "Belum terdaftar · belum lengkap"}
      </Badge>
    </div>
  );
}
