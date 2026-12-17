"use client";

import { BreakdownPanel } from "./BreakdownPanel";
import { TrendChart } from "./TrendChart";
import { formatRupiah } from "@/lib/format";
import { BIAYA_SERIES } from "./dashboardDummyData";
import {
  ENTITY_OPTIONS,
  addMonthlyCost,
  developmentCostByEntity,
} from "./developmentCostDummyData";

/** Tren RKAP vs realisasi biaya; klik bulan untuk rincian 14 kategori */
export function DevelopmentCostTrendChart() {
  return (
    <TrendChart
      dataByEntity={developmentCostByEntity}
      entityOptions={ENTITY_OPTIONS}
      defaultEntity="HO"
      accumulate={addMonthlyCost}
      series={BIAYA_SERIES}
      formatValue={formatRupiah}
      renderDetail={(datum, title, onClose) => (
        <BreakdownPanel
          title={title}
          items={datum.detail}
          onClose={onClose}
        />
      )}
    />
  );
}
