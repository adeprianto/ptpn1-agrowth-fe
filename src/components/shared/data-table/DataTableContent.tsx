"use client";

import { cn } from "cn";
import { AlertTriangle, FilterX, Inbox, RotateCcw, SearchX } from "lucide-react";
import { Button, EmptyState, Skeleton } from "@/components/ui";
import { ColumnHeader } from "./ColumnHeader";
import { useDataTableContext } from "./DataTableContext";
import { DataTableSearchRow } from "./DataTableSearchRow";
import { TABLE_HEAD_BORDER_CLASS, TABLE_HEAD_CLASS } from "./tableTheme";
import {
  cellClassFromMeta,
  headerClassFromMeta,
  type ColumnFilterValue,
  type DataTableColumnMeta,
} from "./dataTableFeatures";

/** Baris header: judul kolom, kontrol sort, dan ikon pembuka filter. */
export function DataTableHead() {
  const { table, state, cellPaddingClass, columnLabel, openFilter } =
    useDataTableContext();
  const activeFilterIds = new Set(state.columnFilters.map((f) => f.id));

  return (
    <thead>
      {table.getHeaderGroups().map((group) => (
        <tr
          key={group.id}
          className={cn("text-xs font-medium", TABLE_HEAD_BORDER_CLASS, TABLE_HEAD_CLASS)}
        >
          {group.headers.map((header) => {
            const column = header.column;
            const meta = column.columnDef.meta as DataTableColumnMeta | undefined;
            const sorted = column.getIsSorted();
            const canSort = column.getCanSort();

            // judul khusus, mis. checkbox "pilih semua" dari selectColumn
            if (meta?.headerContent) {
              return (
                <th
                  key={header.id}
                  className={cn(cellPaddingClass, headerClassFromMeta(meta))}
                >
                  {meta.headerContent}
                </th>
              );
            }

            return (
              <ColumnHeader
                key={header.id}
                label={columnLabel(column)}
                align={meta?.align}
                paddingClass={cellPaddingClass}
                className={headerClassFromMeta(meta)}
                sortKey={canSort ? column.id : undefined}
                sort={sorted ? { key: column.id, direction: sorted } : null}
                onSortChange={
                  canSort
                    ? (next) =>
                        next
                          ? column.toggleSorting(next.direction === "desc", false)
                          : column.clearSorting()
                    : undefined
                }
                // ikon corong membuka modal filter dan menyorot kolom ini
                // ikon corong hanya untuk kolom yang punya daftar centang
                onFilterClick={meta?.filter ? () => openFilter(column.id) : undefined}
                filterActive={activeFilterIds.has(column.id)}
              />
            );
          })}
        </tr>
      ))}

      {/* kotak cari per kolom, tepat di bawah judulnya */}
      <DataTableSearchRow />
    </thead>
  );
}

/** Jumlah baris kerangka saat memuat: setinggi satu halaman, maksimal sekian. */
const MAX_SKELETON_ROWS = 6;

/** Isi tabel, termasuk baris pengganti saat data kosong, gagal, atau sedang dimuat. */
export function DataTableBody() {
  const { table, state, loading, error, cellPaddingClass } = useDataTableContext();
  const rows = table.getRowModel().rows;
  const columnCount = table.getAllLeafColumns().length;

  if (rows.length === 0 && loading) {
    const skeletonRows = Math.min(state.pagination.pageSize, MAX_SKELETON_ROWS);

    return (
      <tbody aria-busy="true">
        {Array.from({ length: skeletonRows }, (_, index) => (
          <tr key={index} className="border-b border-slate-100 last:border-0">
            {Array.from({ length: columnCount }, (_, column) => (
              <td key={column} className={cellPaddingClass}>
                {/* satu teks untuk pembaca layar, bukan per blok */}
                {index === 0 && column === 0 && <span className="sr-only">Memuat data</span>}
                <Skeleton className="h-4 w-full max-w-40" />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    );
  }

  if (rows.length === 0) {
    return (
      <tbody>
        <tr>
          <td colSpan={columnCount} className="p-0">
            {/* sticky + lebar layar: pesan tetap terlihat walau tabel lebar digulir ke samping */}
            <div className="sticky left-0 w-full max-w-[calc(100vw-2rem)] sm:max-w-full">
              {error ? <TableError /> : <TableEmpty />}
            </div>
          </td>
        </tr>
      </tbody>
    );
  }

  return (
    <tbody className={loading ? "opacity-50" : undefined}>
      {rows.map((row) => (
        <tr key={row.id} className="border-b border-slate-100 last:border-0">
          {row.getAllCells().map((cell) => {
            const meta = cell.column.columnDef.meta as
              | DataTableColumnMeta
              | undefined;

            return (
              <td
                key={cell.id}
                className={cn(cellPaddingClass, cellClassFromMeta(meta))}
              >
                <table.FlexRender cell={cell} />
              </td>
            );
          })}
        </tr>
      ))}
    </tbody>
  );
}

/** Gagal memuat: bukan "kosong", jadi tampil sebagai error dengan Coba lagi. */
function TableError() {
  const { error, onRetry } = useDataTableContext();

  return (
    <EmptyState
      icon={AlertTriangle}
      title="Data gagal dimuat"
      description={error ?? undefined}
      action={
        onRetry && (
          <Button size="sm" variant="outline" icon={RotateCcw} onClick={onRetry}>
            Coba lagi
          </Button>
        )
      }
    />
  );
}

/**
 * Tabel kosong. Dengan `empty` di konfigurasi: "Belum ada …" kalau memang
 * belum ada data, atau "Tidak ada hasil" + Hapus semua filter kalau
 * penyebabnya pencarian/filter. Tanpa `empty`: teks `emptyMessage` seperti dulu.
 */
function TableEmpty() {
  const { state, empty, emptyMessage, clearAllFilters } = useDataTableContext();
  const filtered = state.columnFilters.length > 0;

  if (!empty) {
    return <p className="px-4 py-10 text-center text-sm text-slate-500 sm:px-6">{emptyMessage}</p>;
  }

  if (filtered) {
    const keywords = state.columnFilters
      .map((filter) => (filter.value as ColumnFilterValue | undefined)?.search)
      .filter((keyword): keyword is string => Boolean(keyword));

    return (
      <EmptyState
        icon={SearchX}
        title={empty.filtered?.title ?? "Tidak ada hasil"}
        description={
          empty.filtered?.description ??
          (keywords.length > 0
            ? `Tidak ada hasil untuk ${keywords.map((keyword) => `"${keyword}"`).join(", ")}. Coba kata kunci lain atau hapus filter.`
            : "Tidak ada data yang cocok dengan filter yang dipilih.")
        }
        action={
          <Button size="sm" variant="outline" icon={FilterX} onClick={clearAllFilters}>
            Hapus semua filter
          </Button>
        }
      />
    );
  }

  if (empty.none) {
    return (
      <EmptyState
        icon={empty.none.icon ?? Inbox}
        title={empty.none.title}
        description={empty.none.description}
        action={empty.none.action}
      />
    );
  }

  return <p className="px-4 py-10 text-center text-sm text-slate-500 sm:px-6">{emptyMessage}</p>;
}

/**
 * Kotak tabel: pembungkus bergulir horizontal + head + body.
 * Pakai `DataTableHead` / `DataTableBody` langsung kalau butuh markup sendiri.
 */
export function DataTableContent({ className }: { className?: string }) {
  const { tableClassName } = useDataTableContext();

  return (
    <div
      className={cn(
        // tata letak — tabel lebar digulir di dalam kotak ini, bukan di halaman
        "overflow-x-auto",
        // tampilan
        "rounded-2xl border border-slate-200 bg-white",
        className,
      )}
    >
      {/* text-slate-700 = warna teks bawaan sel. Tanpa ini sel mewarisi warna
          body (var(--foreground)) yang jadi #ededed di mode gelap sistem
          operasi — nyaris tak terbaca di atas latar tabel yang putih. */}
      <table className={cn("w-full text-left text-sm text-slate-700", tableClassName)}>
        <DataTableHead />
        <DataTableBody />
      </table>
    </div>
  );
}
