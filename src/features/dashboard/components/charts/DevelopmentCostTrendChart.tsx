"use client";

import { BreakdownPanel } from "./BreakdownPanel";
import { TrendChart } from "./TrendChart";
import { formatRupiah } from "@/lib/format";
import { BIAYA_SERIES, addMonthlyCost } from "./dashboardConstants";
import { useDashboard } from "../DashboardDataContext";

/** Tren RKAP vs realisasi biaya; klik bulan untuk rincian 14 kategori */
export function DevelopmentCostTrendChart() {
  const { developmentCostByEntity, ENTITY_OPTIONS } = useDashboard();

  return (
    <TrendChart
      dataByEntity={developmentCostByEntity}
      entityOptions={ENTITY_OPTIONS}
      defaultEntity={ENTITY_OPTIONS[0]?.value ?? "HO"}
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
