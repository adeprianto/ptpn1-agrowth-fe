import { cn } from "cn";
import {
  TABLE_HEAD_BORDER_CLASS,
  TABLE_HEAD_CLASS,
} from "@/components/shared/data-table";
import { CurrencyInput } from "@/components/ui";
import { BULAN_PANJANG } from "@/lib/format";
import type {
  RkapBudgetCategory,
  RkapBudgetPrevious,
} from "@/types/api/rkap-budget";
import {
  BULAN_SINGKAT,
  KELOMPOK,
  barisAnggaran,
  cellKey,
  cellValue,
  isRowChanged,
  jumlah,
  namaKategori,
  nilaiJenis,
  ringkas,
  type BarisAnggaran,
  type DraftCells,
  type JenisTampilan,
  type RingkasanBulan,
} from "../model/anggaran";
import { bandingkan } from "../model/perbandingan";
import {
  Angka,
  HEAD_CELL,
  NUM_CELL,
  STICKY,
  SelisihCell,
} from "./tableKonsolidasi";

interface AnggaranGridProps {
  categories: RkapBudgetCategory[];
  /** "all" = gabungan LPP + Non-LPP, selalu hanya dibaca */
  jenis: JenisTampilan;
  draft: DraftCells;
  editable: boolean;
  disabled?: boolean;
  errors: Record<string, string>;
  /** Anggaran tahun lalu; null = kolom perbandingan disembunyikan */
  previous: RkapBudgetPrevious | null;
  onCellChange: (
    kategori: RkapBudgetCategory,
    bulanIndex: number,
    digits: string,
  ) => void;
}

/** Tabel isian satu jenis anggaran: 14 kategori × 12 bulan, total, dan perbandingan tahun lalu. */
export function AnggaranGrid(props: AnggaranGridProps) {
  const { categories, jenis, draft, previous } = props;
  const lalu = (kategoriId: number) =>
    nilaiJenis(
      previous?.categories.find((item) => item.id === kategoriId),
      jenis,
    );

  const baris = barisAnggaran(categories, jenis, draft);
  const kelompok = KELOMPOK.map(({ group, label }) => {
    const rows = baris.filter((row) => row.kategori.group === group);
    return {
      group,
      label,
      rows,
      subtotal: ringkas(rows),
      lalu: jumlah(rows.map((row) => lalu(row.kategori.id))),
    };
  }).filter((item) => item.rows.length > 0);

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-300 bg-white">
      <table className="w-max min-w-full text-sm text-slate-700">
        <caption className="sr-only">
          Anggaran RKAP per kategori dan bulan, dalam Rupiah
        </caption>
        <thead className={TABLE_HEAD_CLASS}>
          <tr className={TABLE_HEAD_BORDER_CLASS}>
            <th
              scope="col"
              className={cn(
                HEAD_CELL,
                STICKY,
                "w-72 min-w-72 bg-primary-900 px-4 text-left text-primary-200",
              )}
            >
              Kategori RKAP
              <span className="font-normal text-primary-200"> (Rp)</span>
            </th>
            {BULAN_SINGKAT.map((bulan, index) => (
              <th
                key={bulan}
                scope="col"
                title={BULAN_PANJANG[index]}
                className={cn(HEAD_CELL, "min-w-40 text-right")}
              >
                {bulan}
              </th>
            ))}
            <th
              scope="col"
              className={cn(
                HEAD_CELL,
                "min-w-44 bg-primary-900 text-right text-primary-200",
              )}
            >
              Total Setahun
            </th>
            {previous && (
              <>
                <th
                  scope="col"
                  className={cn(HEAD_CELL, "min-w-40 text-right")}
                >
                  Total {previous.year}
                </th>
                <th
                  scope="col"
                  className={cn(HEAD_CELL, "min-w-36 text-right")}
                >
                  Selisih
                </th>
              </>
            )}
          </tr>
        </thead>

        <tbody>
          {kelompok.map((item) => (
            <KelompokRows
              key={item.group}
              {...props}
              label={item.label}
              rows={item.rows}
              subtotal={item.subtotal}
              subtotalLalu={item.lalu}
              lalu={lalu}
            />
          ))}
        </tbody>

        <tfoot>
          <TotalRow
            label="Total per bulan"
            ringkasan={ringkas(baris)}
            lalu={jumlah(kelompok.map((item) => item.lalu))}
            bandingkan={previous !== null}
            className="border-t-2 border-slate-300 bg-slate-100 text-slate-900"
          />
        </tfoot>
      </table>
    </div>
  );
}

function KelompokRows({
  label,
  rows,
  subtotal,
  subtotalLalu,
  lalu,
  jenis,
  draft,
  editable,
  disabled,
  errors,
  previous,
  onCellChange,
}: Omit<AnggaranGridProps, "categories"> & {
  label: string;
  rows: BarisAnggaran[];
  subtotal: RingkasanBulan;
  subtotalLalu: number | null;
  lalu: (kategoriId: number) => number | null;
}) {
  return (
    <>
      <tr className="border-b border-slate-200 bg-primary-50">
        <th
          scope="rowgroup"
          className={cn(
            STICKY,
            "bg-primary-50 px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-primary-900",
          )}
        >
          {label}
        </th>
        <td colSpan={previous ? 15 : 13} />
      </tr>

      {rows.map(({ kategori, values, total }) => {
        const nama = namaKategori(kategori);
        const changed = isRowChanged(kategori, jenis, draft);
        const nilaiLalu = lalu(kategori.id);

        return (
          <tr
            key={kategori.id}
            className={cn(
              "border-b border-slate-100",
              changed && "bg-secondary-50/60",
            )}
          >
            <th
              scope="row"
              className={cn(
                STICKY,
                "w-72 min-w-72 px-4 py-2 text-left font-medium text-slate-800",
                changed ? "bg-secondary-50" : "bg-white",
              )}
            >
              <span className="block">{nama}</span>
              {changed && (
                <span className="text-xs font-medium text-secondary-800">
                  Belum disimpan
                </span>
              )}
            </th>

            {BULAN_PANJANG.map((bulan, index) => {
              if (!editable || jenis === "all") {
                return (
                  <td key={bulan} className={NUM_CELL}>
                    <Angka value={values[index] ?? null} />
                  </td>
                );
              }

              const key = cellKey(jenis, kategori.id, index);
              const value = cellValue(kategori, jenis, index, draft);

              const error = errors[key];
              const cellChanged = key in draft;
              const id = `anggaran-${key.replaceAll(":", "-")}`;

              return (
                <td key={bulan} className="px-1.5 py-1.5 align-top">
                  <CurrencyInput
                    id={id}
                    aria-label={`${nama}, ${bulan}`}
                    aria-describedby={error ? `${id}-error` : undefined}
                    value={value}
                    onValueChange={(digits) =>
                      onCellChange(kategori, index, digits)
                    }
                    disabled={disabled}
                    invalid={Boolean(error)}
                    className={cn(
                      "py-1.5",
                      cellChanged &&
                        !error &&
                        "border-secondary-400 bg-secondary-50",
                    )}
                  />
                  {error && (
                    <p
                      id={`${id}-error`}
                      className="mt-1 text-xs text-rose-600"
                    >
                      {error}
                    </p>
                  )}
                </td>
              );
            })}

            <td
              className={cn(
                NUM_CELL,
                "bg-slate-50 font-semibold text-slate-900",
              )}
            >
              <Angka value={total} />
            </td>
            {previous && (
              <>
                <td className={NUM_CELL}>
                  <Angka value={nilaiLalu} />
                </td>
                <SelisihCell perbandingan={bandingkan(total, nilaiLalu)} />
              </>
            )}
          </tr>
        );
      })}

      <TotalRow
        label={`Subtotal ${label}`}
        ringkasan={subtotal}
        lalu={subtotalLalu}
        bandingkan={previous !== null}
        className="border-b border-slate-200 bg-slate-50 text-slate-800"
      />
    </>
  );
}

function TotalRow({
  label,
  ringkasan,
  lalu,
  bandingkan: tampilkanPerbandingan,
  className,
}: {
  label: string;
  ringkasan: RingkasanBulan;
  lalu: number | null;
  bandingkan: boolean;
  className: string;
}) {
  return (
    <tr className={cn("font-semibold", className)}>
      <th
        scope="row"
        className={cn(STICKY, "px-4 py-2.5 text-left", className)}
      >
        {label}
      </th>
      {ringkasan.months.map((value, index) => (
        <td key={BULAN_SINGKAT[index]} className={NUM_CELL}>
          <Angka value={value} />
        </td>
      ))}
      <td className={NUM_CELL}>
        <Angka value={ringkasan.total} />
      </td>
      {tampilkanPerbandingan && (
        <>
          <td className={NUM_CELL}>
            <Angka value={lalu} />
          </td>
          <SelisihCell perbandingan={bandingkan(ringkasan.total, lalu)} />
        </>
      )}
    </tr>
  );
}
