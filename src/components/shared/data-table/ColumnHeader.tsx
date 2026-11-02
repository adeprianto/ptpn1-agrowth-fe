"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, Filter } from "lucide-react";
import { cn } from "cn";
import type { StickyCellProps } from "./stickyColumns";

export type SortDirection = "asc" | "desc";

export interface SortState<K extends string = string> {
  key: K;
  direction: SortDirection;
}

/** Satu pilihan di daftar centang modal filter. */
export interface FilterOption {
  value: string;
  label: string;
  /** Opsional: judul kelompok, mis. "Head Office" / "Regional" / "Unit" */
  group?: string;
}

interface ColumnHeaderProps<K extends string> {
  label: string;
  /** Diisi kalau kolom ini bisa di-sort */
  sortKey?: K;
  sort?: SortState<K> | null;
  onSortChange?: (sort: SortState<K> | null) => void;
  /** Diisi kalau kolom ini punya daftar centang; memunculkan ikon corong */
  onFilterClick?: () => void;
  /** Warnai ikon corong saat filter kolom ini sedang aktif */
  filterActive?: boolean;
  /** Perataan isi header; samakan dengan perataan selnya */
  align?: "left" | "center" | "right";
  /** Padding sel header — diisi `DataTable` mengikuti kerapatan tabel */
  paddingClass?: string;
  className?: string;
  /** Posisi menempel untuk kolom identitas (lihat `meta.sticky`) */
  stickyProps?: StickyCellProps;
}

const justifyClass = {
  left: "justify-start",
  center: "justify-center",
  right: "justify-end",
} as const;

/**
 * Sel judul kolom: teks judul yang bisa diklik untuk mengurutkan, plus ikon
 * corong yang membuka modal filter kolom itu.
 *
 * Urutan sort berputar: naik → turun → tanpa urutan.
 */
export function ColumnHeader<K extends string>({
  label,
  sortKey,
  sort,
  onSortChange,
  onFilterClick,
  filterActive = false,
  align = "left",
  paddingClass = "px-4 py-3",
  className = "",
  stickyProps,
}: ColumnHeaderProps<K>) {
  const sortable = sortKey !== undefined && onSortChange !== undefined;
  const activeDirection = sortable && sort?.key === sortKey ? sort.direction : null;

  function cycleSort() {
    if (!sortable) return;

    if (activeDirection === null) {
      onSortChange({ key: sortKey, direction: "asc" });
    } else if (activeDirection === "asc") {
      onSortChange({ key: sortKey, direction: "desc" });
    } else {
      onSortChange(null);
    }
  }

  const SortIcon =
    activeDirection === "asc"
      ? ArrowUp
      : activeDirection === "desc"
        ? ArrowDown
        : ArrowUpDown;

  return (
    <th
      {...stickyProps}
      className={cn(paddingClass, "font-medium", className, stickyProps?.className)}
    >
      <div className={cn("flex items-center gap-1", justifyClass[align])}>
        {sortable ? (
          <button
            type="button"
            onClick={cycleSort}
            aria-label={`Urutkan berdasarkan ${label}`}
            className={cn(
              // tata letak
              "group flex items-center gap-1",
              // teks
              "whitespace-nowrap",
              // interaksi
              "rounded hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
              // keadaan
              activeDirection && "font-semibold",
            )}
          >
            {label}
            {/* ikon urut hanya terlihat di kolom yang sedang diurutkan, atau saat disorot */}
            <SortIcon
              className={cn(
                "h-3 w-3 shrink-0",
                activeDirection
                  ? "text-secondary-300"
                  : "text-white/50 group-hover:text-white",
              )}
            />
          </button>
        ) : (
          <span className="whitespace-nowrap">{label}</span>
        )}

        {onFilterClick && (
          <button
            type="button"
            onClick={onFilterClick}
            aria-label={`Filter ${label}`}
            aria-haspopup="dialog"
            className={cn(
              // tata letak
              "flex h-5 w-5 shrink-0 items-center justify-center",
              // tampilan
              "rounded",
              // keadaan
              filterActive
                ? "bg-secondary-300 text-secondary-950"
                : "text-white/75 hover:bg-white/15 hover:text-white",
            )}
          >
            <Filter className="h-3 w-3" />
          </button>
        )}
      </div>
    </th>
  );
}
