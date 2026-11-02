import type { CSSProperties } from "react";
import { cn } from "cn";

/** Kolom bantu yang ikut menempel kalau kolom sesudahnya menempel. */
const LEADING_HELPER_COLUMNS = new Set(["__rowNumber", "__select"]);

/**
 * Id kolom yang menempel di kiri, berurutan dari kolom pertama: kolom
 * bertanda `meta.sticky`, ditambah kolom No/centang di depannya.
 */
export function stickyPrefix(
  columns: { id: string; sticky: boolean }[],
): string[] {
  const ids: string[] = [];
  for (let index = 0; index < columns.length; index++) {
    const column = columns[index];
    if (column.sticky) {
      ids.push(column.id);
      continue;
    }
    // kolom No hanya ikut kalau ada kolom menempel sesudahnya
    const restSticky = columns.slice(index + 1).findIndex((next) => next.sticky);
    const onlyHelpersBetween =
      restSticky >= 0 &&
      columns
        .slice(index, index + 1 + restSticky)
        .every((between) => LEADING_HELPER_COLUMNS.has(between.id));
    if (onlyHelpersBetween) {
      ids.push(column.id);
      continue;
    }
    break;
  }
  return ids;
}

export interface StickyCellProps {
  className?: string;
  style?: CSSProperties;
  "data-sticky-index"?: number;
}

/**
 * Kelas & posisi untuk satu sel kolom yang menempel. `background` wajib
 * pekat supaya isi kolom lain yang lewat di bawahnya tidak tembus.
 * Posisi `left` dibaca dari variabel CSS yang diukur `DataTableContent`.
 */
export function stickyCellProps(
  stickyIds: string[],
  columnId: string,
  background: string,
): StickyCellProps {
  const index = stickyIds.indexOf(columnId);
  if (index < 0) return {};

  return {
    className: cn(
      "sm:sticky z-[1]",
      background,
      // tepi kolom menempel terakhir; garisnya muncul saat tabel digulir
      index === stickyIds.length - 1 && "sticky-edge",
    ),
    style: { left: `var(--sticky-left-${index}, 0px)` },
    "data-sticky-index": index,
  };
}
