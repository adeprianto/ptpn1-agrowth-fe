"use client";

import { useMemo } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  numberColumn,
  rowNumberColumn,
  titleColumn,
  toValueOptions,
  type DataTableState,
  type FilterOption,
  type TableConfig,
} from "@/components/shared/data-table";
import {
  Badge,
  ButtonLink,
  TagChipList,
} from "@/components/ui";
import { formatNumber, orDash } from "@/lib/format";
import {
  BIDANG_LABEL,
  JENIS_KOMPETENSI_LABEL,
  JENIS_PSDM_LABEL,
  JENIS_PSDM_TONE,
  type Pelatihan,
} from "../model/pelatihan";

const col = createDataTableColumnHelper<Pelatihan>();

/**
 * Ubah peta nilai→label jadi opsi checklist.
 * Yang dicentang adalah nilai yang dikenal backend, yang dibaca pengguna
 * adalah labelnya.
 */
function optionsFrom<T extends string>(
  labels: Record<T, string>,
): FilterOption[] {
  return (Object.keys(labels) as T[]).map((value) => ({
    value,
    label: labels[value],
  }));
}

interface PelatihanTableOptions {
  startIndex?: number;
  /** Isi checklist kolom Tag; diambil dari GET /api/trainings/tags */
  tagOptions?: string[];
  /** Isi checklist kolom Penyelenggara; diambil dari GET /api/trainings/vendors */
  vendorOptions?: FilterOption[];
  onDelete?: (row: Pelatihan) => void;
}

/** Konfigurasi tabel program pembelajaran. */
export function createTrainingTableConfig({
  startIndex = 1,
  tagOptions = [],
  vendorOptions = [],
  onDelete,
}: PelatihanTableOptions = {}): TableConfig<Pelatihan> {
  return defineTableConfig<Pelatihan>({
    getRowId: (row) => row.id,
    tableClassName: "min-w-320",
    globalSearch: {
      placeholder: "Cari kode, nama program, atau tag...",
      label: "Cari program pembelajaran",
    },
    emptyMessage:
      "Belum ada program pembelajaran yang cocok dengan pencarian atau filter.",
    columns: col.columns([
      rowNumberColumn<Pelatihan>(startIndex),
      col.accessor((row) => row.kode ?? "", {
        id: "code",
        header: "Kode",
        meta: {
          sticky: true,
          nowrap: true,
          cellClassName: "font-medium tabular-nums text-slate-900",
        },
        cell: ({ getValue }) => orDash(getValue() as string),
      }),
      titleColumn<Pelatihan>({
        id: "name",
        header: "Nama Program",
        value: (row) => row.nama,
        subtitle: (row) => row.deskripsi,
        meta: { sticky: true, width: "min-w-64" },
      }),
      col.accessor((row) => row.penyelenggara ?? "", {
        id: "vendor",
        header: "Penyelenggara",
        meta: {
          search: { placeholder: "Cari penyelenggara..." },
          filter: { options: vendorOptions },
          cellClassName: "text-slate-700",
        },
        cell: ({ getValue }) => orDash(getValue() as string),
      }),

      col.accessor((row) => row.jenisPsdmLabel, {
        id: "hr_development_type",
        header: "Jenis Pengembangan",
        meta: {
          label: "Jenis Pengembangan",
          filter: { options: optionsFrom(JENIS_PSDM_LABEL) },
          nowrap: true,
        },
        cell: ({ row }) =>
          row.original.jenisPsdm ? (
            <Badge tone={JENIS_PSDM_TONE[row.original.jenisPsdm]}>
              {row.original.jenisPsdmLabel}
            </Badge>
          ) : (
            <span className="text-slate-500">-</span>
          ),
      }),
      col.accessor((row) => row.jenisKompetensiLabel, {
        id: "competency_type",
        header: "Jenis Kompetensi",
        meta: {
          label: "Jenis Kompetensi",
          filter: { options: optionsFrom(JENIS_KOMPETENSI_LABEL) },
          cellClassName: "text-slate-700",
        },
      }),
      col.accessor((row) => row.bidangLabel, {
        id: "learning_sector",
        header: "Bidang",
        meta: {
          label: "Bidang",
          filter: { options: optionsFrom(BIDANG_LABEL) },
          nowrap: true,
          cellClassName: "text-slate-700",
        },
      }),
      col.accessor((row) => row.tags.join(" "), {
        id: "tags",
        header: "Tag",
        // satu baris punya banyak tag, jadi tidak ada urutan yang masuk akal
        enableSorting: false,
        meta: {
          label: "Tag",
          filter: { options: toValueOptions(tagOptions) },
          width: "min-w-48",
        },
        cell: ({ row }) => <TagChipList tags={row.original.tags} />,
      }),
      numberColumn<Pelatihan>({
        id: "realizations_count",
        header: "Realisasi",
        value: (row) => row.jumlahRealisasi,
        suffix: "kali",
        // backend belum mengizinkan pengurutan berdasarkan jumlah realisasi
        meta: { headerClassName: "whitespace-nowrap" },
      }),
      actionsColumn<Pelatihan>({
        ariaLabel: (row) => `Aksi untuk ${row.nama}`,
        actions: (row) => [
          {
            label: "Edit",
            icon: Pencil,
            href: `/dashboard/program-pelatihan/${row.id}/edit`,
          },
          ...(onDelete
            ? [
                {
                  // backend menolak hapus program yang sudah dipakai laporan; alasannya ditulis di labelnya
                  label:
                    row.jumlahRealisasi > 0
                      ? `Hapus (sudah dipakai ${formatNumber(row.jumlahRealisasi)} laporan)`
                      : "Hapus",
                  icon: Trash2,
                  variant: "danger" as const,
                  disabled: row.jumlahRealisasi > 0,
                  onClick: () => onDelete(row),
                },
              ]
            : []),
        ],
      }),
    ]),
  });
}

interface PelatihanTableProps extends PelatihanTableOptions {
  rows: Pelatihan[];
  rowCount: number;
  tableState: DataTableState;
  loading?: boolean;
  /** Pesan gagal memuat; tabel menampilkan error + Coba lagi, bukan kosong */
  error?: string | null;
  onRetry?: () => void;
}

export function PelatihanTable({
  rows,
  rowCount,
  tableState,
  loading = false,
  error,
  onRetry,
  startIndex,
  tagOptions,
  vendorOptions,
  onDelete,
}: PelatihanTableProps) {
  const config = useMemo(
    () => createTrainingTableConfig({ startIndex, tagOptions, vendorOptions, onDelete }),
    [startIndex, tagOptions, vendorOptions, onDelete],
  );

  return (
    <DataTable
      config={config}
      data={rows}
      rowCount={rowCount}
      tableState={tableState}
      loading={loading}
      error={error}
      onRetry={onRetry}
      empty={{
        none: {
          title: "Belum ada program pembelajaran",
          description:
            "Program yang ditambahkan tampil di sini dan bisa dipilih saat membuat laporan realisasi.",
          action: (
            <ButtonLink
              href="/dashboard/program-pelatihan/create"
              size="sm"
              icon={Plus}
            >
              Tambah Program
            </ButtonLink>
          ),
        },
      }}
    />
  );
}
