import { cn } from "cn";
import { TABLE_HEAD_CLASS } from "@/components/shared/data-table";
import { formatRupiah } from "@/lib/format";
import type { CklActivityCost, CklCostTotals } from "../../types/onboarding";
import { CKL_FIXED_COSTS, sumOtherCosts } from "../../utils/cklCost";

const Empty = () => <span className="text-slate-500">Belum diisi</span>;

const money = (value: number | null) => (value === null ? <Empty /> : formatRupiah(value));

interface CklCostBreakdownProps {
  activities: CklActivityCost[];
  totals: CklCostTotals;
}

/**
 * Rincian biaya onboarding: baris jenis biaya × kolom kegiatan, ditutup total.
 * Biaya lain-lain dijumlah per kegiatan dan nama tiap itemnya ikut tampil.
 */
export function CklCostBreakdown({ activities, totals }: CklCostBreakdownProps) {
  const cell = "px-4 py-2.5 text-right tabular-nums align-top";

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full min-w-160 text-sm">
        <thead className={TABLE_HEAD_CLASS}>
          <tr>
            <th className="px-4 py-2.5 text-left text-xs font-medium align-top">Rincian</th>
            {activities.map((a) => (
              <th key={a.activity} className="px-4 py-2.5 text-right text-xs font-medium align-top">
                {a.label}
                {/* lokasi menempel di judul kegiatannya, bukan baris angka yang rata kanan */}
                <span className="mt-0.5 block font-normal text-primary-100">{a.location ?? "Lokasi belum diisi"}</span>
              </th>
            ))}
            <th className="px-4 py-2.5 text-right text-xs font-medium align-top">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {CKL_FIXED_COSTS.map(({ field, total, label }) => (
            <tr key={field}>
              <th scope="row" className="px-4 py-2.5 text-left font-normal text-slate-600">
                {label}
              </th>
              {activities.map((a) => (
                <td key={a.activity} className={cn(cell, "text-slate-800")}>
                  {money(a[field])}
                </td>
              ))}
              <td className={cn(cell, "font-medium text-slate-900")}>{formatRupiah(totals[total])}</td>
            </tr>
          ))}
          <tr>
            <th scope="row" className="px-4 py-2.5 text-left align-top font-normal text-slate-600">
              Biaya lain-lain
            </th>
            {activities.map((a) => (
              <td key={a.activity} className={cn(cell, "text-slate-800")}>
                {a.other_costs.length === 0 ? (
                  <span className="text-slate-500">-</span>
                ) : (
                  <>
                    {formatRupiah(sumOtherCosts(a.other_costs))}
                    <ul className="mt-1 space-y-0.5 text-xs text-slate-500">
                      {a.other_costs.map((c, i) => (
                        <li key={i}>
                          {c.name} · {formatRupiah(c.amount)}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </td>
            ))}
            <td className={cn(cell, "font-medium text-slate-900")}>{formatRupiah(totals.other)}</td>
          </tr>
          <tr className="bg-slate-50">
            <th scope="row" className="px-4 py-3 text-left font-semibold text-slate-900">
              Total
            </th>
            {activities.map((a) => (
              <td key={a.activity} className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                {formatRupiah(a.total)}
              </td>
            ))}
            <td className="px-4 py-3 text-right font-semibold tabular-nums text-primary-700">
              {formatRupiah(totals.grand_total)}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
