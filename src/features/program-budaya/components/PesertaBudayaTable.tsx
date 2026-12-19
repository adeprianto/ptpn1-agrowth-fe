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
import { levelBodLabel } from "@/features/pegawai/model/pegawai";
import type { PesertaBudaya } from "../model/budaya";

const col = createDataTableColumnHelper<PesertaBudaya>();

interface PesertaBudayaTableProps {
  peserta: PesertaBudaya[];
  /**
   * Keluarkan peserta dari daftar. Harus beridentitas tetap (useCallback)
   * supaya kolom tabel tidak dibuat ulang setiap render.
   */
  onRemove?: (pegawaiId: string) => void;
  disabled?: boolean;
}

/** Daftar karyawan peserta satu laporan entity. */
export function PesertaBudayaTable({ peserta, onRemove, disabled = false }: PesertaBudayaTableProps) {
  const config = useMemo(
    () =>
      defineTableConfig<PesertaBudaya>({
        getRowId: (row) => row.pegawaiId,
        tableClassName: "min-w-180",
        density: "compact",
        emptyMessage: onRemove
          ? "Belum ada peserta. Acak per level atau pilih dari tabel karyawan."
          : "Laporan ini belum memiliki daftar peserta.",
        columns: col.columns([
          rowNumberColumn<PesertaBudaya>(1),
          col.accessor("nik", {
            header: "NIK",
            meta: {
              search: { placeholder: "Cari NIK..." },
              nowrap: true,
              cellClassName: "font-mono text-xs text-slate-700",
            },
          }),
          col.accessor("nama", {
            header: "Nama Peserta",
            meta: { search: { placeholder: "Cari nama..." }, width: "min-w-56" },
            cell: ({ row }) => (
              <Link
                href={`/dashboard/pegawai/${row.original.pegawaiId}`}
                className="font-medium text-slate-800 hover:text-primary-700 hover:underline"
              >
                {row.original.nama}
              </Link>
            ),
          }),
          col.accessor((row) => row.levelBod ?? 99, {
            id: "levelBod",
            header: "BOD Level",
            meta: { nowrap: true, cellClassName: "text-slate-700" },
            cell: ({ row }) => levelBodLabel(row.original.levelBod),
          }),
          col.accessor("penempatan", {
            header: "Entity / Unit Penempatan",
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
                      aria-label={`Keluarkan ${row.original.nama} dari peserta`}
                      disabled={disabled}
                      onClick={() => onRemove(row.original.pegawaiId)}
                      className="rounded-lg p-1.5 text-slate-500 pointer-coarse:min-h-11 pointer-coarse:min-w-11 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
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
