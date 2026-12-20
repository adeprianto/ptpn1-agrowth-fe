"use client";

import { ConsolidationPanel } from "./ConsolidationPanel";
import { TargetRealisasiChart } from "./TargetRealisasiChart";
import { formatNumber } from "@/lib/format";
import { formatPercent } from "./format";
import { useDashboard } from "../DashboardDataContext";
import type { JamBidangDatum } from "./dashboardConstants";

const COLORS = { target: "#fdda9e", realisasi: "#d09600" }; // Jam = emas (secondary)
const TOP_N = 3;

const formatHours = (value: number) => `${formatNumber(value)} Jam`;

function CompetencyHourSummary({ data }: { data: JamBidangDatum[] }) {
  const total = data.reduce((sum, row) => sum + row.realisasi, 0);
  const share = (value: number) => (total > 0 ? (value / total) * 100 : 0);
  const [dominan, ...rest] = [...data].sort(
    (a, b) => b.realisasi - a.realisasi,
  );

  const rows = [dominan, ...rest.slice(0, TOP_N - 1)].map((row, index) => ({
    name: `${index + 1}. ${row.bidang}`,
    color: COLORS.realisasi,
    value: formatHours(row.realisasi),
    note: (
      <span className="block">
        <b>{formatPercent(share(row.realisasi))}</b> dari total realisasi jam
        PTPN
      </span>
    ),
    bar: share(row.realisasi),
  }));

  return (
    <ConsolidationPanel
      accent={COLORS.realisasi}
      title="Bidang Paling Dominan"
      caption={`${data.length} bidang · realisasi PTPN ${formatHours(total)}`}
      headline={dominan.bidang}
      headlineUnit={`${formatPercent(share(dominan.realisasi))} dari total realisasi jam PTPN`}
      rows={rows}
      footer={
        <p className="rounded-lg bg-white px-3 py-2 text-[11px] text-slate-500">
          Menampilkan {TOP_N} bidang dengan jam realisasi terbanyak. Bidang
          diambil dari program PSDM; jam PLDP, Program Budaya, dan kegiatan
          lain masuk &quot;Lainnya&quot;.
        </p>
      }
    />
  );
}

/** Realisasi jam pembelajaran per bidang kompetensi (RKAP per bidang belum ada) */
export function CompetencyHourChart() {
  const { jamPerBidang: data } = useDashboard();

  return (
    <TargetRealisasiChart
      data={data}
      categoryKey="bidang"
      formatValue={formatHours}
      colors={COLORS}
      subject="RKAP jam"
      withTarget={false}
      side={<CompetencyHourSummary data={data} />}
    />
  );
}
