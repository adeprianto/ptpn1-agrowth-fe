"use client";

import { useEffect, useState, type ReactNode } from "react";
import { RotateCcw, X } from "lucide-react";
import { SearchInput } from "@/components/ui/Input";
import { useDataTableContext } from "./DataTableContext";
import type { ColumnFilterValue } from "./dataTableFeatures";

interface ChipProps {
  label: string;
  /** Diisi kalau chip bisa diklik untuk membuka kembali modal filternya */
  onOpen?: () => void;
  onRemove: () => void;
  removeLabel: string;
}

function FilterChip({ label, onOpen, onRemove, removeLabel }: ChipProps) {
  return (
    <span className="flex items-center gap-1 rounded-full bg-primary-50 py-1 pl-1 pr-1.5 text-xs font-medium text-primary-700">
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          className="rounded-full px-2 py-0.5 hover:bg-primary-100"
        >
          {label}
        </button>
      ) : (
        <span className="px-2 py-0.5">{label}</span>
      )}

      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel}
        className="rounded-full p-0.5 hover:bg-primary-100"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}

/**
 * Chip untuk tiap filter yang sedang aktif. Pencarian dan daftar centang
 * dapat chip sendiri-sendiri supaya bisa dilepas satu per satu.
 */
export function DataTableActiveFilters() {
  const {
    state,
    columnLabel,
    table,
    filterFields,
    openFilter,
    setColumnSearch,
    setColumnValues,
  } = useDataTableContext();

  if (state.columnFilters.length === 0) return null;

  const hasChecklist = (columnId: string) =>
    filterFields.some((field) => field.id === columnId);

  return (
    <>
      <span className="text-slate-500">Filter aktif:</span>

      {state.columnFilters.flatMap((filter) => {
        const column = table.getColumn(filter.id);
        const label = column ? columnLabel(column) : filter.id;
        const value = filter.value as ColumnFilterValue;
        const chips: ReactNode[] = [];

        if (value?.search) {
          chips.push(
            <FilterChip
              key={`${filter.id}-search`}
              label={`${label}: "${value.search}"`}
              removeLabel={`Hapus pencarian ${label}`}
              onRemove={() => setColumnSearch(filter.id, "")}
            />,
          );
        }

        if (value?.values?.length) {
          chips.push(
            <FilterChip
              key={`${filter.id}-values`}
              label={`${label}: ${value.values.length} dipilih`}
              removeLabel={`Hapus filter ${label}`}
              onOpen={hasChecklist(filter.id) ? () => openFilter(filter.id) : undefined}
              onRemove={() => setColumnValues(filter.id, undefined)}
            />,
          );
        }

        return chips;
      })}
    </>
  );
}

/** Kembalikan pencarian, filter, dan urutan ke nilai awal. */
export function DataTableResetButton() {
  const { state } = useDataTableContext();

  if (!state.isDirty) return null;

  return (
    <button
      type="button"
      onClick={state.reset}
      className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
    >
      <RotateCcw aria-hidden className="h-3.5 w-3.5" />
      Reset filter
    </button>
  );
}

/** Jeda sebelum ketikan diterapkan, supaya tiap huruf tidak memanggil API. */
const SEARCH_DEBOUNCE_MS = 400;

/** Kotak cari utama di atas tabel (lihat `TableConfig.globalSearch`). */
export function DataTableGlobalSearch() {
  const { state, globalSearch } = useDataTableContext();
  const applied = state.globalSearch;
  const [draft, setDraft] = useState(applied);

  // Kalau pencarian diubah dari luar (tombol Reset), kotak ini ikut
  // menyesuaikan. Disamakan saat render, bukan lewat efek.
  const [lastApplied, setLastApplied] = useState(applied);
  if (applied !== lastApplied) {
    setLastApplied(applied);
    // nilai yang diterapkan sudah di-trim; jangan timpa ketikan sendiri, nanti spasi di ujungnya hilang
    if (draft.trim() !== applied) setDraft(applied);
  }

  const { setGlobalSearch } = state;
  useEffect(() => {
    if (draft.trim() === applied) return;
    const timer = setTimeout(() => setGlobalSearch(draft), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draft, applied, setGlobalSearch]);

  if (!globalSearch) return null;

  return (
    <div className="w-full sm:w-80">
      <SearchInput
        value={draft}
        onValueChange={setDraft}
        placeholder={globalSearch.placeholder}
        aria-label={globalSearch.label ?? "Cari"}
      />
    </div>
  );
}

/**
 * Baris di atas tabel: kotak cari utama (kalau diaktifkan lewat
 * `globalSearch`), chip filter yang sedang aktif, dan tombol Reset filter.
 *
 * Filter per kolom tetap dipasang dari header kolom — kotak cari di bawah
 * judulnya, atau ikon corong untuk daftar centang — dan hasilnya tampil
 * sebagai chip yang bisa dilepas satu per satu.
 *
 * @example Tambahkan kontrol sendiri di sisi kiri
 * <DataTableToolbar>
 *   <ButtonLink href="/dashboard/pegawai/create">Tambah</ButtonLink>
 * </DataTableToolbar>
 */
export function DataTableToolbar({ children }: { children?: ReactNode }) {
  const { filterFields, searchFields, globalSearch, state } = useDataTableContext();

  const hasFilters = filterFields.length > 0 || searchFields.length > 0;
  // baris kosong tidak dirender, supaya tidak ada celah di atas tabel
  if (!globalSearch && !children && (!hasFilters || !state.isDirty)) return null;
  if (!hasFilters && !globalSearch) return <div>{children}</div>;

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <DataTableGlobalSearch />
      {children}
      <DataTableActiveFilters />
      <DataTableResetButton />
    </div>
  );
}
