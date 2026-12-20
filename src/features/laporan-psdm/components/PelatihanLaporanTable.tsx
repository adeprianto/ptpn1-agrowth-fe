"use client";

import { useMemo } from "react";
import Link from "next/link";
import { FilePlus, FileText } from "lucide-react";
import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  numberColumn,
  rowNumberColumn,
  toValueOptions,
  type DataTableState,
  type FilterOption,
} from "@/components/shared/data-table";
import { Badge, TagChipList } from "@/components/ui";
import { orDash } from "@/lib/format";
import {
  BIDANG_LABEL,
  JENIS_KOMPETENSI_LABEL,
  JENIS_PSDM_LABEL,
  jenisPsdmTone,
  type JenisPsdm,
  type Pelatihan,
} from "@/features/program-pelatihan/model/pelatihan";
import { pesertaEntityColumns } from "./pesertaEntityColumns";
import type { EntityKolom } from "../api/laporan";
import type { LaporanSection } from "../model/section";

const col = createDataTableColumnHelper<Pelatihan>();

/**
 * Ubah peta nilai -> label jadi pilihan checklist filter.
 * Yang dikirim ke backend nilainya (mis. "bod_boc"), yang dibaca user labelnya.
 */
function optionsFrom(labels: Record<string, string>): FilterOption[] {
  return Object.entries(labels).map(([value, label]) => ({ value, label }));
}

/**
 * Kolom tabel pelatihan di halaman Laporan Realisasi PSDM (konsolidasi atau
 * per kategori). Kolom paling kanan berisi aksi untuk menambah atau melihat
 * laporannya.
 *
 * Id kolom = nama parameter filter di backend, jadi filter yang dicentang
 * bisa langsung diteruskan ke API (lihat fetcher di LaporanPsdmList).
 */
function buildColumns(
  startIndex: number,
  tagOptions: string[],
  vendorOptions: FilterOption[],
  section: LaporanSection,
  entities: EntityKolom[],
) {
  const { only, except = [] } = section.jenisPsdm;
  // Pilihan filter Jenis Pengembangan (jenis pengembangan SDM pelatihan)
  // hanya yang milik halaman ini; halaman yang hanya memuat satu jenis (mis.
  // Agro Wallet) tidak perlu kolom ini sama sekali.
  const jenisOptions = optionsFrom(JENIS_PSDM_LABEL).filter(
    (option) =>
      (!only || only.includes(option.value as JenisPsdm)) &&
      !except.includes(option.value as JenisPsdm),
  );

  return col.columns([
    rowNumberColumn<Pelatihan>(startIndex),
    col.accessor((row) => row.nama, {
      id: "name",
      header: "Nama Pelatihan",
      meta: { sticky: true, width: "min-w-72", search: { placeholder: "Cari nama pelatihan..." } },
      // nama jadi tautan ke daftar laporannya: kolomnya menempel di kiri, menu aksi ada di ujung kanan tabel
      cell: ({ row }) =>
        row.original.jumlahRealisasi > 0 ? (
          <Link
            href={`${section.basePath}/pelatihan/${row.original.id}`}
            className="rounded-sm font-medium text-primary-800 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
          >
            {row.original.nama}
          </Link>
        ) : (
          <span className="font-medium text-slate-800">{row.original.nama}</span>
        ),
    }),
    // peserta seluruh laporan pelatihan ini (di kategori halaman ini) per entity
    ...pesertaEntityColumns<Pelatihan>({
      entities,
      perEntity: (row) => row.pesertaPerEntity,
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

    ...(jenisOptions.length > 1
      ? [
          col.accessor((row) => row.jenisPsdmLabel, {
            id: "hr_development_type",
            header: "Jenis Pengembangan",
            meta: { filter: { options: jenisOptions }, nowrap: true },
            cell: ({ row, getValue }) => (
              <Badge tone={jenisPsdmTone(row.original.jenisPsdm)}>{getValue() as string}</Badge>
            ),
          }),
        ]
      : []),
    col.accessor((row) => row.jenisKompetensiLabel, {
      id: "competency_type",
      header: "Jenis Kompetensi",
      meta: {
        filter: { options: optionsFrom(JENIS_KOMPETENSI_LABEL) },
        cellClassName: "text-slate-700",
      },
      cell: ({ getValue }) => orDash(getValue() as string),
    }),
    col.accessor((row) => row.bidangLabel, {
      id: "learning_sector",
      header: "Bidang",
      meta: {
        filter: { options: optionsFrom(BIDANG_LABEL) },
        nowrap: true,
        cellClassName: "text-slate-700",
      },
    }),
    col.accessor((row) => row.tags.join(" "), {
      id: "tags",
      header: "Tag Pelatihan",
      // satu pelatihan punya banyak tag, jadi kolom ini tidak diurutkan
      enableSorting: false,
      meta: {
        search: { placeholder: "Cari tag..." },
        filter: { options: toValueOptions(tagOptions) },
        width: "min-w-48",
      },
      cell: ({ row }) => <TagChipList tags={row.original.tags} />,
    }),
    {
      ...numberColumn<Pelatihan>({
        id: "realizations_count",
        header: "Jumlah Laporan",
        value: (row) => row.jumlahRealisasi,
        suffix: "laporan",
        meta: { headerClassName: "whitespace-nowrap" },
      }),
      // backend belum mengizinkan pengurutan berdasarkan jumlah realisasi
      enableSorting: false,
    },

    actionsColumn<Pelatihan>({
      ariaLabel: (row) => `Aksi laporan untuk ${row.nama}`,
      actions: (row) => [
        // laporan baru hanya dari halaman financing (financing diambil dari halaman)
        ...(section.kategoriRkap
          ? [
              {
                label: "Tambah Laporan",
                icon: FilePlus,
                href: `${section.basePath}/pelatihan/${row.id}/create`,
                // pelatihan non-aktif tidak menerima laporan baru
                disabled: !row.aktif,
              },
            ]
          : []),
        {
          label: row.aktif ? "Lihat / Ubah Laporan" : "Lihat Laporan",
          icon: FileText,
          href: `${section.basePath}/pelatihan/${row.id}`,
          // belum ada laporan yang bisa dilihat atau diubah
          disabled: row.jumlahRealisasi === 0,
        },
      ],
    }),
  ]);
}

interface PelatihanLaporanTableProps {
  rows: Pelatihan[];
  rowCount: number;
  tableState: DataTableState;
  loading?: boolean;
  startIndex: number;
  /** Isi checklist filter kolom Tag, dari GET /api/trainings/tags */
  tagOptions: string[];
  /** Isi checklist filter kolom Penyelenggara, dari GET /api/trainings/vendors */
  vendorOptions: FilterOption[];
  /** Halaman konsolidasi atau satu kategori PSDM: menentukan link aksi & kolom Jenis Pengembangan */
  section: LaporanSection;
  /** Kolom peserta per entity (HO, Reg 1, ...) */
  entities: EntityKolom[];
}

export function PelatihanLaporanTable({
  rows,
  rowCount,
  tableState,
  loading = false,
  startIndex,
  tagOptions,
  vendorOptions,
  section,
  entities,
}: PelatihanLaporanTableProps) {
  const config = useMemo(
    () =>
      defineTableConfig<Pelatihan>({
        columns: buildColumns(startIndex, tagOptions, vendorOptions, section, entities),
        getRowId: (row) => row.id,
        tableClassName: "min-w-360",
        globalSearch: { placeholder: "Cari kode, nama program, atau tag...", label: "Cari program pembelajaran" },
        emptyMessage:
          "Tidak ada pelatihan yang cocok dengan pencarian atau filter.",
      }),
    [startIndex, tagOptions, vendorOptions, section, entities],
  );

  return (
    <DataTable
      config={config}
      data={rows}
      rowCount={rowCount}
      tableState={tableState}
      loading={loading}
    />
  );
}
