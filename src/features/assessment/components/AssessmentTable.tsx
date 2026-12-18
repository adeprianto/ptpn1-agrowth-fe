"use client";

import { useMemo } from "react";
import { Eye, Pencil, Trash2, Users } from "lucide-react";
import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  linkColumn,
  NUMBER_CELL_CLASS,
  rowNumberColumn,
  type DataTableState,
  type FilterOption,
} from "@/components/shared/data-table";
import { Badge } from "@/components/ui";
import { formatDateRange, formatNumber, formatRupiah } from "@/lib/format";
import { ASSESSMENT_PATH, BULAN_OPTIONS, type KegiatanAssessment } from "../model/assessment";

const col = createDataTableColumnHelper<KegiatanAssessment>();

interface AssessmentTableProps {
  rows: KegiatanAssessment[];
  rowCount: number;
  tableState: DataTableState;
  loading?: boolean;
  startIndex: number;
  /** Isi checklist filter kolom Vendor: vendor yang dipakai pada tahun terpilih */
  vendorOptions: FilterOption[];
  onDelete: (row: KegiatanAssessment) => void;
}

/**
 * Tabel kegiatan assessment satu tahun. Id kolom = nama parameter
 * cari/filter/sort di backend (dipetakan di AssessmentList).
 */
export function AssessmentTable({
  rows,
  rowCount,
  tableState,
  loading = false,
  startIndex,
  vendorOptions,
  onDelete,
}: AssessmentTableProps) {
  const config = useMemo(
    () =>
      defineTableConfig<KegiatanAssessment>({
        getRowId: (row) => row.id,
        tableClassName: "min-w-280",
        globalSearch: { placeholder: "Cari nama kegiatan atau vendor...", label: "Cari kegiatan" },
        emptyMessage: "Tidak ada kegiatan yang cocok dengan pencarian atau filter.",
        empty: {
          none: {
            title: "Belum ada kegiatan assessment",
            description: "Kegiatan yang ditambahkan untuk tahun ini tampil di sini beserta peserta dan biayanya.",
          },
        },
        columns: col.columns([
          rowNumberColumn<KegiatanAssessment>(startIndex),
          linkColumn<KegiatanAssessment>({
            id: "name",
            header: "Nama Kegiatan",
            value: (row) => row.nama,
            href: (row) => `${ASSESSMENT_PATH}/${row.id}`,
            subtitle: (row) => row.deskripsi,
            meta: { sticky: true, width: "min-w-72" },
          }),
          col.accessor((row) => row.mulai, {
            id: "start_date",
            header: "Tanggal",
            // filter kolom tanggal berisi pilihan bulan (bulan dari tanggal mulai)
            meta: {
              filter: { options: BULAN_OPTIONS },
              nowrap: true,
              cellClassName: "text-slate-700",
            },
            cell: ({ row }) => formatDateRange(row.original.mulai, row.original.selesai),
          }),
          col.accessor((row) => row.vendor ?? "", {
            id: "vendor",
            header: "Vendor",
            enableSorting: false,
            meta: {
              label: "Vendor",
              filter: { options: vendorOptions },
              width: "min-w-56",
              cellClassName: "text-slate-700",
            },
            cell: ({ row }) => row.original.vendor ?? <span className="text-slate-500">-</span>,
          }),
          col.accessor((row) => row.jumlahPeserta, {
            id: "total_participants",
            header: "Peserta",
            meta: { align: "right", nowrap: true, cellClassName: NUMBER_CELL_CLASS },
            cell: ({ row }) =>
              row.original.jumlahPeserta === 0 ? (
                <Badge tone="amber">Belum ada peserta</Badge>
              ) : (
                `${formatNumber(row.original.jumlahPeserta)} orang`
              ),
          }),
          col.accessor((row) => row.biayaAssessment, {
            id: "assessment_cost",
            header: "Biaya Assessment",
            meta: { align: "right", nowrap: true, cellClassName: NUMBER_CELL_CLASS },
            cell: ({ getValue }) => formatRupiah(getValue()),
          }),
          col.accessor((row) => row.biayaFeedback, {
            id: "feedback_cost",
            header: "Biaya Feedback",
            meta: { align: "right", nowrap: true, cellClassName: NUMBER_CELL_CLASS },
            cell: ({ getValue }) => formatRupiah(getValue()),
          }),
          col.accessor((row) => row.totalBiaya, {
            id: "total_cost",
            header: "Total Biaya",
            meta: {
              align: "right",
              nowrap: true,
              cellClassName: "font-medium text-slate-800 tabular-nums",
            },
            cell: ({ getValue }) => formatRupiah(getValue()),
          }),
          actionsColumn<KegiatanAssessment>({
            ariaLabel: (row) => `Aksi untuk ${row.nama}`,
            actions: (row) => [
              { label: "Lihat Detail", icon: Eye, href: `${ASSESSMENT_PATH}/${row.id}` },
              { label: "Kelola Peserta & Biaya", icon: Users, href: `${ASSESSMENT_PATH}/${row.id}/peserta` },
              { label: "Ubah Kegiatan", icon: Pencil, href: `${ASSESSMENT_PATH}/${row.id}/edit` },
              {
                label: "Hapus",
                icon: Trash2,
                variant: "danger" as const,
                onClick: () => onDelete(row),
              },
            ],
          }),
        ]),
      }),
    [startIndex, vendorOptions, onDelete],
  );

  return (
    <DataTable config={config} data={rows} rowCount={rowCount} tableState={tableState} loading={loading} />
  );
}
