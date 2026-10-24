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
import type { PesertaPldp } from "../model/pldp";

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
          ? "Belum ada peserta. Pilih karyawan di tabel atau unggah dari Excel."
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
            cell: ({ row }) =>
              row.original.pegawaiId ? (
                <Link
                  href={`/dashboard/pegawai/${row.original.pegawaiId}`}
                  className="font-medium text-slate-800 hover:text-emerald-700 hover:underline"
                >
                  {row.original.nama}
                </Link>
              ) : (
                // alumni yang NIK-nya sudah tidak ada di data karyawan
                <Badge tone="slate">Tidak ada di data karyawan</Badge>
              ),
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
