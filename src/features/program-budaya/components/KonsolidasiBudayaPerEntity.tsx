import { cn } from "cn";
import {
  TABLE_HEAD_BORDER_CLASS,
  TABLE_HEAD_CLASS,
} from "@/components/shared/data-table";
import {
  ENTITY_TIPE_BY_TYPE,
  ENTITY_TIPE_LABEL,
} from "@/features/organisasi/model/entity";
import {
  labelPeriode,
  tanpaLaporan,
  type KonsolidasiBudaya,
} from "../model/budaya";
import {
  HEAD_CELL,
  HeadAngka,
  KOLOM_KEGIATAN,
  KOLOM_PESERTA,
  SelAngka,
  STICKY,
} from "./tabelKonsolidasiBudaya";

const KOLOM = [KOLOM_KEGIATAN, ...KOLOM_PESERTA];

export function KonsolidasiBudayaPerEntity({
  data,
}: {
  data: KonsolidasiBudaya;
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-300 bg-white">
      <table className="w-max min-w-full text-sm text-slate-700">
        <caption className="sr-only">
          Laporan program budaya per entity, {labelPeriode(data.filter)}
        </caption>
        <thead className={TABLE_HEAD_CLASS}>
          <tr className={TABLE_HEAD_BORDER_CLASS}>
            <th
              scope="col"
              className={cn(
                HEAD_CELL,
                STICKY,
                "min-w-48 bg-primary-900 px-4 text-left",
              )}
            >
              Entity
            </th>
            <HeadAngka kolom={KOLOM} />
          </tr>
        </thead>

        <tbody>
          {data.perEntity.map((baris) => (
            <tr key={baris.entityId} className="border-b border-slate-100">
              <th
                scope="row"
                className={cn(
                  STICKY,
                  "bg-white px-4 py-2.5 text-left font-medium text-slate-900",
                )}
              >
                {baris.entityNama}
                <span className="block text-xs font-normal text-slate-500">
                  {ENTITY_TIPE_LABEL[ENTITY_TIPE_BY_TYPE[baris.entityTipe]]}
                </span>
              </th>
              <SelAngka
                angka={baris}
                kolom={KOLOM}
                kosong={tanpaLaporan(baris)}
              />
            </tr>
          ))}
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
