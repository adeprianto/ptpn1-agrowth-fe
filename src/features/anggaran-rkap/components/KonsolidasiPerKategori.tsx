import { Fragment } from "react";
import { cn } from "cn";
import {
  TABLE_HEAD_BORDER_CLASS,
  TABLE_HEAD_CLASS,
} from "@/components/shared/data-table";
import type { RkapBudgetSummary } from "@/types/api/rkap-budget";
import { namaKategori } from "../model/anggaran";
import {
  matriksKategori,
  type JenisKonsolidasi,
  type NilaiBaris,
} from "../model/konsolidasi";
import { bandingkan } from "../model/perbandingan";
import {
  Angka,
  HEAD_CELL,
  NUM_CELL,
  STICKY,
  SelisihCell,
} from "./tableKonsolidasi";

interface KonsolidasiPerKategoriProps {
  summary: RkapBudgetSummary;
  jenis: JenisKonsolidasi;
  bandingkan: boolean;
}

/** Matriks 14 kategori (PSDM lalu Non-PSDM) × entity, nilai = total setahun. */
export function KonsolidasiPerKategori({
  summary,
  jenis,
  bandingkan: tampilkanPerbandingan,
}: KonsolidasiPerKategoriProps) {
  const { kelompok, total } = matriksKategori(summary, jenis);
  const jumlahKolom = summary.entities.length + (tampilkanPerbandingan ? 3 : 1);

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-300 bg-white">
      <table className="w-max min-w-full text-sm text-slate-700">
        <caption className="sr-only">
          Anggaran RKAP {summary.year} per kategori dan entity, total setahun
          dalam Rupiah
        </caption>
        <thead className={TABLE_HEAD_CLASS}>
          <tr className={TABLE_HEAD_BORDER_CLASS}>
            <th
              scope="col"
              className={cn(
                HEAD_CELL,
                STICKY,
                "w-72 min-w-72 bg-primary-900 px-4 text-left",
              )}
            >
              Kategori RKAP <span className="font-normal">(Rp)</span>
            </th>
            {summary.entities.map(({ entity }) => (
              <th
                key={entity.id}
                scope="col"
                className={cn(HEAD_CELL, "min-w-36 text-right")}
              >
                {entity.name}
              </th>
            ))}
            <th
              scope="col"
              className={cn(HEAD_CELL, "min-w-40 bg-primary-950 text-right")}
            >
              Total {summary.year}
            </th>
            {tampilkanPerbandingan && (
              <>
                <th
                  scope="col"
                  className={cn(HEAD_CELL, "min-w-40 text-right")}
                >
                  Total {summary.previous_year}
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
          {kelompok.map(({ group, label, rows, subtotal }) => (
            <Fragment key={group}>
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
                <td colSpan={jumlahKolom} />
              </tr>

              {rows.map((row) => (
                <BarisNilai
                  key={row.kategori.id}
                  label={namaKategori(row.kategori)}
                  nilai={row}
                  tampilkanPerbandingan={tampilkanPerbandingan}
                  className="border-b border-slate-100"
                  labelClassName="bg-white font-medium text-slate-800"
                />
              ))}

              <BarisNilai
                label={`Subtotal ${label}`}
                nilai={subtotal}
                tampilkanPerbandingan={tampilkanPerbandingan}
                className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-800"
                labelClassName="bg-slate-50"
              />
            </Fragment>
          ))}
        </tbody>

        <tfoot>
          <BarisNilai
            label="Total"
            nilai={total}
            tampilkanPerbandingan={tampilkanPerbandingan}
            className="border-t-2 border-slate-300 bg-slate-100 font-semibold text-slate-900"
            labelClassName="bg-slate-100"
          />
        </tfoot>
      </table>
    </div>
  );
}

function BarisNilai({
  label,
  nilai,
  tampilkanPerbandingan,
  className,
  labelClassName,
}: {
  label: string;
  nilai: NilaiBaris;
  tampilkanPerbandingan: boolean;
  className: string;
  labelClassName: string;
}) {
  return (
    <tr className={className}>
      <th
        scope="row"
        className={cn(
          STICKY,
          "w-72 min-w-72 px-4 py-2.5 text-left",
          labelClassName,
        )}
      >
        {label}
      </th>
      {nilai.perEntity.map((value, index) => (
        <td key={index} className={NUM_CELL}>
          <Angka value={value} />
        </td>
      ))}
      <td className={cn(NUM_CELL, "bg-slate-50 font-semibold text-slate-900")}>
        <Angka value={nilai.total} />
      </td>
      {tampilkanPerbandingan && (
        <>
          <td className={NUM_CELL}>
            <Angka value={nilai.lalu} />
          </td>
          <SelisihCell perbandingan={bandingkan(nilai.total, nilai.lalu)} />
        </>
      )}
    </tr>
  );
}
