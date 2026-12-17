import { Eye, LockOpen, Undo2 } from "lucide-react";
import { cn } from "cn";
import {
  TABLE_HEAD_BORDER_CLASS,
  TABLE_HEAD_CLASS,
} from "@/components/shared/data-table";
import { Badge, Button, ButtonLink, ProgressBar } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type {
  RkapBudgetEntity,
  RkapBudgetPeriod,
  RkapBudgetSummary,
  RkapBudgetSummaryEntity,
} from "@/types/api/rkap-budget";
import { STATUS_PERIODE } from "../model/anggaran";
import { hrefIsian, persenTerisi } from "../model/konsolidasi";
import { bandingkan } from "../model/perbandingan";
import {
  Angka,
  HEAD_CELL,
  NUM_CELL,
  STICKY,
  SelisihCell,
} from "./tableKonsolidasi";

interface KonsolidasiPerEntityProps {
  summary: RkapBudgetSummary;
  periode: RkapBudgetPeriod;
  /** Tampilkan kolom total tahun lalu dan selisih */
  bandingkan: boolean;
  onBukaUlang: (entity: RkapBudgetEntity) => void;
  onCabut: (entity: RkapBudgetEntity) => void;
}

export function KonsolidasiPerEntity({
  summary,
  periode,
  bandingkan: tampilkanPerbandingan,
  onBukaUlang,
  onCabut,
}: KonsolidasiPerEntityProps) {
  const totalSel = summary.total_cells * summary.entities.length;
  const selTerisi = summary.entities.reduce(
    (total, item) => total + item.filled_cells,
    0,
  );

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-300 bg-white">
      <table className="w-max min-w-full text-sm text-slate-700">
        <caption className="sr-only">
          Anggaran RKAP {summary.year} per entity, total setahun dalam Rupiah
        </caption>
        <thead className={TABLE_HEAD_CLASS}>
          <tr className={TABLE_HEAD_BORDER_CLASS}>
            <th
              scope="col"
              className={cn(
                HEAD_CELL,
                STICKY,
                "min-w-44 bg-primary-900 px-4 text-left",
              )}
            >
              Entity
            </th>
            <th scope="col" className={cn(HEAD_CELL, "min-w-36 text-right")}>
              Anggaran LPP (Rp)
            </th>
            <th scope="col" className={cn(HEAD_CELL, "min-w-36 text-right")}>
              Anggaran Non-LPP (Rp)
            </th>
            <th scope="col" className={cn(HEAD_CELL, "min-w-36 text-right")}>
              Total {summary.year} (Rp)
            </th>
            {tampilkanPerbandingan && (
              <>
                <th
                  scope="col"
                  className={cn(HEAD_CELL, "min-w-36 text-right")}
                >
                  Total {summary.previous_year} (Rp)
                </th>
                <th
                  scope="col"
                  className={cn(HEAD_CELL, "min-w-36 text-right")}
                >
                  Selisih
                </th>
              </>
            )}
            <th scope="col" className={cn(HEAD_CELL, "min-w-40 text-left")}>
              Kelengkapan
            </th>
            <th scope="col" className={cn(HEAD_CELL, "min-w-40 text-left")}>
              Status periode
            </th>
            <th scope="col" className={cn(HEAD_CELL, "min-w-40 text-left")}>
              Terakhir diubah
            </th>
            <th scope="col" className={cn(HEAD_CELL, "text-left")}>
              Aksi
            </th>
          </tr>
        </thead>

        <tbody>
          {summary.entities.map((item) => (
            <BarisEntity
              key={item.entity.id}
              item={item}
              summary={summary}
              periode={periode}
              tampilkanPerbandingan={tampilkanPerbandingan}
              onBukaUlang={onBukaUlang}
              onCabut={onCabut}
            />
          ))}
        </tbody>

        <tfoot>
          <tr className="border-t-2 border-slate-300 bg-slate-100 font-semibold text-slate-900">
            <th
              scope="row"
              className={cn(STICKY, "bg-slate-100 px-4 py-3 text-left")}
            >
              Total konsolidasi
            </th>
            <td className={NUM_CELL}>
              <Angka value={summary.totals.lpp} />
            </td>
            <td className={NUM_CELL}>
              <Angka value={summary.totals.non_lpp} />
            </td>
            <td className={NUM_CELL}>
              <Angka value={summary.totals.all} />
            </td>
            {tampilkanPerbandingan && (
              <>
                <td className={NUM_CELL}>
                  <Angka value={summary.previous_totals.all} />
                </td>
                <SelisihCell
                  perbandingan={bandingkan(
                    summary.totals.all,
                    summary.previous_totals.all,
                  )}
                />
              </>
            )}
            <td className="px-3 py-3">
              <Kelengkapan
                label="Kelengkapan semua entity"
                filled={selTerisi}
                total={totalSel}
              />
            </td>
            <td colSpan={3} />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function BarisEntity({
  item,
  summary,
  periode,
  tampilkanPerbandingan,
  onBukaUlang,
  onCabut,
}: {
  item: RkapBudgetSummaryEntity;
  summary: RkapBudgetSummary;
  periode: RkapBudgetPeriod;
  tampilkanPerbandingan: boolean;
  onBukaUlang: (entity: RkapBudgetEntity) => void;
  onCabut: (entity: RkapBudgetEntity) => void;
}) {
  const { entity } = item;

  return (
    <tr className="border-b border-slate-100 align-top">
      <th
        scope="row"
        className={cn(
          STICKY,
          "bg-white px-4 py-2.5 text-left font-medium text-slate-900",
        )}
      >
        {entity.name}
      </th>
      <td className={NUM_CELL}>
        <Angka value={item.totals.lpp} />
      </td>
      <td className={NUM_CELL}>
        <Angka value={item.totals.non_lpp} />
      </td>
      <td className={cn(NUM_CELL, "font-semibold text-slate-900")}>
        <Angka value={item.totals.all} />
      </td>
      {tampilkanPerbandingan && (
        <>
          <td className={NUM_CELL}>
            <Angka value={item.previous_totals.all} />
          </td>
          <SelisihCell
            perbandingan={bandingkan(item.totals.all, item.previous_totals.all)}
          />
        </>
      )}
      <td className="px-3 py-2.5">
        {item.filled_cells === 0 ? (
          <Badge tone="slate">Belum diisi</Badge>
        ) : (
          <Kelengkapan
            label={`Kelengkapan ${entity.name}`}
            filled={item.filled_cells}
            total={summary.total_cells}
          />
        )}
      </td>
      <td className="px-3 py-2.5">
        <StatusPeriode item={item} periode={periode} />
      </td>
      <td className="whitespace-nowrap px-3 py-2.5">
        {item.updated_at ? (
          <>
            <span className="block">
              {formatDate(item.updated_at.slice(0, 10), "short")}
            </span>
            {item.updated_by && (
              <span className="block text-xs text-slate-500">
                oleh {item.updated_by}
              </span>
            )}
          </>
        ) : (
          <span className="text-slate-500">–</span>
        )}
      </td>
      <td className="px-3 py-1.5">
        <div className="flex gap-1">
          <ButtonLink
            href={hrefIsian(summary.year, entity.id)}
            variant="ghost"
            size="sm"
            icon={Eye}
            aria-label={`Lihat / ubah anggaran ${entity.name}`}
          >
            Lihat / ubah
          </ButtonLink>
          {item.period_status === "CLOSED" && (
            <Button
              variant="ghost"
              size="sm"
              icon={LockOpen}
              aria-label={`Buka ulang pengisian ${entity.name}`}
              onClick={() => onBukaUlang(entity)}
            >
              Buka ulang
            </Button>
          )}
          {item.period_status === "EXTENDED" && (
            <Button
              variant="ghost"
              size="sm"
              icon={Undo2}
              aria-label={`Cabut perpanjangan ${entity.name}`}
              onClick={() => onCabut(entity)}
            >
              Cabut
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}

function Kelengkapan({
  label,
  filled,
  total,
}: {
  label: string;
  filled: number;
  total: number;
}) {
  return (
    <div className="w-36">
      <ProgressBar value={persenTerisi(filled, total)} label={label} />
      <p className="mt-1 text-xs font-normal text-slate-600 tabular-nums">
        {filled}/{total} sel
      </p>
    </div>
  );
}

function StatusPeriode({
  item,
  periode,
}: {
  item: RkapBudgetSummaryEntity;
  periode: RkapBudgetPeriod;
}) {
  if (item.period_status === null) {
    return (
      <span className="text-xs text-slate-500">Tidak terikat periode</span>
    );
  }

  const { label, tone } = STATUS_PERIODE[item.period_status];
  const keterangan =
    item.period_status === "OPEN"
      ? `s/d ${formatDate(periode.closes_on, "short")}`
      : item.period_status === "EXTENDED" && item.extension
        ? `s/d ${formatDate(item.extension.until, "short")}`
        : item.period_status === "NOT_YET_OPEN"
          ? `mulai ${formatDate(periode.opens_on, "short")}`
          : null;

  return (
    <div>
      <Badge tone={tone}>{label}</Badge>
      {keterangan && (
        <span className="mt-1 block text-xs text-slate-500">{keterangan}</span>
      )}
      {item.period_status === "EXTENDED" && item.extension?.reason && (
        <span className="mt-0.5 block max-w-56 text-xs text-slate-500">
          Alasan: {item.extension.reason}
        </span>
      )}
    </div>
  );
}
