"use client";

import { ConsolidationPanel } from "./ConsolidationPanel";
import { TargetRealisasiChart } from "./TargetRealisasiChart";
import { formatNumber } from "@/lib/format";
import { formatPercent } from "./format";
import {
  formatEntityName,
  formatEntityShort,
  jamPerRegional as data,
} from "./dashboardDummyData";
import { capaian, isOverTarget } from "./overTarget";

const COLORS = { target: "#fdda9e", realisasi: "#d09600" }; // Jam = emas (secondary)

const formatHours = (value: number) => `${formatNumber(value)} Jam`;

function TrainingHourSummary() {
  const target = data.reduce((sum, row) => sum + row.target, 0);
  const realisasi = data.reduce((sum, row) => sum + row.realisasi, 0);
  const persen = capaian(realisasi, target);
  const over = isOverTarget(realisasi, target);
  const gap = target - realisasi;

  return (
    <ConsolidationPanel
      accent={COLORS.realisasi}
      title="Total Konsolidasi Jam"
      caption={`Seluruh ${data.length} entitas (HO & regional)`}
      headline={formatNumber(realisasi)}
      headlineUnit={`/ ${formatHours(target)}`}
      progress={{
        percent: persen,
        label: `${formatPercent(persen)} RKAP tercapai`,
        over,
      }}
      rows={[
        { name: "RKAP", color: COLORS.target, value: formatHours(target) },
        {
          name: "Realisasi",
          color: COLORS.realisasi,
          value: formatHours(realisasi),
          over,
        },
        {
          name: gap > 0 ? "Gap ke RKAP" : "Lebih dari RKAP",
          color: "#cbd5e1",
          value: formatHours(Math.abs(gap)),
        },
      ]}
    />
  );
}

export function TrainingHourChart() {
  return (
    <TargetRealisasiChart
      data={data}
      categoryKey="regional"
      formatTick={formatEntityShort}
      formatName={formatEntityName}
      formatValue={formatHours}
      colors={COLORS}
      subject="RKAP jam"
      side={<TrainingHourSummary />}
    />
  );
}
