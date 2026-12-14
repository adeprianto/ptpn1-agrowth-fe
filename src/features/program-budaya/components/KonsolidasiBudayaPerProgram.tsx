import { Fragment } from "react";
import Link from "next/link";
import { cn } from "cn";
import {
  TABLE_HEAD_BORDER_CLASS,
  TABLE_HEAD_CLASS,
} from "@/components/shared/data-table";
import {
  labelPeriode,
  programPath,
  tanpaLaporan,
  type KonsolidasiBudaya,
} from "../model/budaya";
import {
  HEAD_CELL,
  HeadAngka,
  KOLOM_KEGIATAN,
  KOLOM_LAPORAN,
  KOLOM_PESERTA,
  SelAngka,
  STICKY,
} from "./tabelKonsolidasiBudaya";

const KOLOM = [KOLOM_KEGIATAN, KOLOM_LAPORAN, ...KOLOM_PESERTA];

/** Program dikelompokkan per kelompok; program tanpa laporan tetap tampil */
export function KonsolidasiBudayaPerProgram({
  data,
}: {
  data: KonsolidasiBudaya;
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-300 bg-white">
      <table className="w-max min-w-full text-sm text-slate-700">
        <caption className="sr-only">
          Laporan program budaya per program, {labelPeriode(data.filter)}
        </caption>
        <thead className={TABLE_HEAD_CLASS}>
          <tr className={TABLE_HEAD_BORDER_CLASS}>
            <th
              scope="col"
              className={cn(
                HEAD_CELL,
                STICKY,
                "min-w-56 bg-primary-900 px-4 text-left",
              )}
            >
              Program
            </th>
            <HeadAngka kolom={KOLOM} />
          </tr>
        </thead>

        <tbody>
          {data.perKelompok.map((kelompok) => {
            const programs = data.perProgram.filter(
              (program) => program.kelompok === kelompok.kelompok,
            );
            if (programs.length === 0) return null;

            return (
              <Fragment key={kelompok.kelompok}>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th
                    scope="colgroup"
                    colSpan={KOLOM.length + 1}
                    className="px-4 py-2 text-left text-xs font-semibold text-slate-600"
                  >
                    {kelompok.kelompokLabel}
                  </th>
                </tr>
                {programs.map((program) => (
                  <tr
                    key={program.programId}
                    className="border-b border-slate-100"
                  >
                    <th
                      scope="row"
                      className={cn(
                        STICKY,
                        "bg-white px-4 py-2.5 text-left font-medium",
                      )}
                    >
                      <Link
                        href={programPath(String(program.programId))}
                        className="text-primary-700 hover:underline"
                      >
                        {program.programNama}
                      </Link>
                    </th>
                    <SelAngka
                      angka={program}
                      kolom={KOLOM}
                      kosong={tanpaLaporan(program)}
                    />
                  </tr>
                ))}
                <tr className="border-b border-slate-200 font-semibold text-slate-900">
                  <th
                    scope="row"
                    className={cn(STICKY, "bg-white px-4 py-2.5 text-left")}
                  >
                    Subtotal
                  </th>
                  <SelAngka angka={kelompok} kolom={KOLOM} />
                </tr>
              </Fragment>
            );
          })}
        </tbody>

        <tfoot>
          <tr className="border-t-2 border-slate-300 bg-slate-100 font-semibold text-slate-900">
            <th
              scope="row"
              className={cn(STICKY, "bg-slate-100 px-4 py-3 text-left")}
            >
              Konsolidasi PTPN I
            </th>
            <SelAngka angka={data.total} kolom={KOLOM} />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
