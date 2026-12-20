"use client";

import { TrendChart, type TrendSeriesStyle } from "./TrendChart";
import { formatNumber } from "@/lib/format";
import {
  KARPEL_LEVELS,
  KARPIM_LEVELS,
  PESERTA_SERIES,
  addLevelTrend,
  levelKey,
  type EntityScope,
  type Level,
  type LevelTrendPoint,
} from "./dashboardConstants";
import { useDashboard } from "../DashboardDataContext";
import { CapaianValue, capaian } from "./overTarget";

const sumOf = (
  values: LevelTrendPoint["targetLevel"],
  levels: readonly Level[],
) =>
  levels.reduce((sum, level) => sum + values[levelKey(level)], 0);

/** Rincian Karpim & Karpel di tooltip: realisasi / RKAP (capaian) */
function KarpimKarpelDetail({
  datum,
  unit,
}: {
  datum: LevelTrendPoint;
  unit: string;
}) {
  const groups = [
    { ...PESERTA_SERIES.karpim, levels: KARPIM_LEVELS },
    { ...PESERTA_SERIES.karpel, levels: KARPEL_LEVELS },
  ];

  return (
    <div className="space-y-1 text-[11px]">
      {groups.map((group) => {
        const realisasi = sumOf(datum.realisasiLevel, group.levels);
        const target = sumOf(datum.targetLevel, group.levels);
        return (
          <div
            key={group.name}
            className="flex items-center justify-between gap-6"
          >
            <span className="flex items-center gap-1.5 text-slate-500">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: group.color }}
              />
              {group.name}
            </span>
            <span className="tabular-nums text-slate-700">
              {formatNumber(realisasi)} / {formatNumber(target)} {unit} ·{" "}
              <CapaianValue percent={capaian(realisasi, target)} />
            </span>
          </div>
        );
      })}
    </div>
  );
}

function LevelTrendChart({
  data,
  series,
  unit,
}: {
  data: Record<EntityScope, LevelTrendPoint[]>;
  series: { target: TrendSeriesStyle; realisasi: TrendSeriesStyle };
  unit: string;
}) {
  const { ENTITY_SCOPE_OPTIONS } = useDashboard();
  return (
    <TrendChart
      dataByEntity={data}
      entityOptions={ENTITY_SCOPE_OPTIONS}
      defaultEntity="ALL"
      accumulate={addLevelTrend}
      series={series}
      formatValue={(value) => `${formatNumber(value)} ${unit}`}
      tooltipExtra={(datum) => (
        <KarpimKarpelDetail datum={datum} unit={unit} />
      )}
    />
  );
}

const PESERTA_TREND_SERIES = {
  target: { name: "RKAP", color: "#d4e9ff", labelText: "#2a4562" },
  realisasi: {
    name: "Realisasi",
    color: PESERTA_SERIES.karpel.color,
    labelText: "#ffffff",
  },
};

const JAM_TREND_SERIES = {
  target: { name: "RKAP", color: "#fdda9e", labelText: "#5c4000" },
  realisasi: { name: "Realisasi", color: "#d09600", labelText: "#332200" },
};

/** Tren RKAP vs realisasi peserta per bulan */
export function ParticipantTrendChart() {
  const { pesertaTrenPerEntity } = useDashboard();
  return (
    <LevelTrendChart
      data={pesertaTrenPerEntity}
      series={PESERTA_TREND_SERIES}
      unit="Orang"
    />
  );
}

/** Tren RKAP vs realisasi jam pembelajaran per bulan */
export function TrainingHourTrendChart() {
  const { jamTrenPerEntity } = useDashboard();
  return (
    <LevelTrendChart
      data={jamTrenPerEntity}
      series={JAM_TREND_SERIES}
      unit="Jam"
    />
  );
}
