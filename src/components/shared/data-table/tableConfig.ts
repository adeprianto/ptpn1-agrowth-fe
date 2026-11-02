import type { ReactNode } from "react";
import type { RowData, SortingState } from "@tanstack/react-table";
import type { LucideIcon } from "lucide-react";
import type { DataTableColumnDef } from "./dataTableFeatures";

/**
 * Tampilan tabel kosong dua varian. Kalau diisi, menggantikan `emptyMessage`.
 */
export interface TableEmptyConfig {
  /** Tabel memang belum berisi data (tanpa filter aktif) */
  none?: { title: string; description?: string; action?: ReactNode; icon?: LucideIcon };
  /** Ada data, tetapi pencarian/filter tidak menghasilkan apa pun */
  filtered?: { title?: string; description?: string };
}

/**
 * Kotak cari utama di atas tabel. Mode server: isinya dikirim ke fetcher
 * sebagai `params.search` (petakan sendiri ke parameter API). Mode client:
 * baris disaring di browser berdasarkan teks semua nilainya.
 */
export interface GlobalSearchConfig {
  /** Sebutkan apa saja yang dicari, mis. "Cari kode, nama, atau tag..." */
  placeholder: string;
  /** Label untuk pembaca layar; default "Cari" */
  label?: string;
}

/** Kerapatan baris. `compact` untuk tabel sisipan di halaman detail. */
export type TableDensity = "compact" | "normal";

/**
 * Konfigurasi satu tabel: kolom plus semua pilihan tampilannya.
 *
 * Dipisah dari komponen supaya bisa didefinisikan sekali per modul, diekspor,
 * lalu dipakai ulang di halaman mana pun.
 */
export interface TableConfig<TRow extends RowData> {
  columns: DataTableColumnDef<TRow>[];
  /** Kunci baris yang stabil; wajib kalau baris bisa berubah urutan */
  getRowId?: (row: TRow) => string;
  defaultSorting?: SortingState;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  /** Teks satu baris saat kosong; dipakai kalau `empty` tidak diisi */
  emptyMessage?: string;
  /**
   * Tampilan kosong yang membedakan "belum ada data" dan "tidak ada hasil
   * filter", lengkap dengan tombol aksi. Judul `none`: "Belum ada <objek>".
   */
  empty?: TableEmptyConfig;
  /** Kelas lebar minimum tabel, mis. "min-w-300" untuk tabel berkolom banyak */
  tableClassName?: string;
  density?: TableDensity;
  /** Kotak cari utama di atas tabel; tanpa ini hanya ada cari per kolom */
  globalSearch?: GlobalSearchConfig;
  /** Baris tombol filter + chip filter aktif di atas tabel */
  showToolbar?: boolean;
  showPagination?: boolean;
}

/** Nilai bawaan yang berlaku kalau konfigurasi tidak menyebutkannya. */
export const TABLE_CONFIG_DEFAULTS = {
  defaultPageSize: 10,
  pageSizeOptions: [5, 10, 15, 25, 50],
  emptyMessage: "Tidak ada data yang cocok dengan filter.",
  tableClassName: "min-w-200",
  density: "normal",
  showToolbar: true,
  showPagination: true,
} as const satisfies Omit<TableConfig<never>, "columns" | "getRowId" | "defaultSorting" | "empty">;

/**
 * Tandai sebuah objek sebagai konfigurasi tabel. Fungsinya cuma menjaga
 * inferensi tipe kolom — tidak mengubah isinya.
 *
 * @example
 * // src/features/organisasi/components/unit/unitTableConfig.tsx
 * export const unitTableConfig = defineTableConfig<Unit>({
 *   columns: buildUnitColumns(),
 *   getRowId: (unit) => unit.id,
 *   defaultSorting: [{ id: "nama", desc: false }],
 *   tableClassName: "min-w-220",
 * });
 */
export function defineTableConfig<TRow extends RowData>(
  config: TableConfig<TRow>,
): TableConfig<TRow> {
  return config;
}

/** Padding sel per kerapatan — dipakai header maupun isi supaya sejajar. */
export const densityCellClass: Record<TableDensity, string> = {
  compact: "px-4 py-2.5",
  normal: "px-6 py-4",
};

/**
 * Padding kiri-kanan saja, untuk baris yang paddingnya vertikal sendiri
 * (mis. baris kotak cari). Dipisah karena menumpuk `py-4` dan `py-2` dalam
 * satu className tidak bisa diandalkan — yang menang urutan di CSS Tailwind,
 * bukan urutan penulisan.
 */
export const densityPaddingXClass: Record<TableDensity, string> = {
  compact: "px-4",
  normal: "px-6",
};
