"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Rectangle,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from "recharts";
import { formatRupiah } from "@/lib/format";
import { TabBar } from "@/components/ui";
import type { ChartTooltipProps } from "./chartTooltip";
import { formatCompact, formatPercent } from "./format";
import {
  BIAYA_SERIES,
  formatEntityName,
  type BiayaRegionalDatum,
} from "./dashboardConstants";
import { useDashboard } from "../DashboardDataContext";
import {
  ChartLegend,
  OVER_COLOR,
  OverBadge,
  OverTargetNotice,
  SerapanBadge,
  capaian,
  capaianTone,
  isOverTarget,
} from "./overTarget";
import { DIMMED_OPACITY } from "./overTargetBarShape";
import { BreakdownPanel } from "./BreakdownPanel";

const COLORS = {
  target: BIAYA_SERIES.target.color,
  realisasi: BIAYA_SERIES.realisasi.color,
};

const formatRegionalLabel = (value: string) => {
  if (value.toUpperCase() === "HO") {
    return "HO";
  }
  return `R${value}`;
};

const formatAxisTick = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    notation: "compact",
    compactDisplay: "short",
  }).format(value);
};

/**
 * Tick sumbu X: nama entity + pil serapan RKAP di bawahnya, supaya serapan
 * terbaca tanpa perlu hover. Entity terpilih ditebalkan, lainnya dipudarkan.
 */
function serapanTick(data: BiayaRegionalDatum[], selected: string | null) {
  function SerapanTick(props: {
    x?: number | string;
    y?: number | string;
    payload?: { value?: string | number };
  }) {
    const value = String(props.payload?.value ?? "");
    const datum = data.find((item) => item.regional === value);
    const percent = datum ? capaian(datum.realisasi, datum.target) : 0;
    const over = percent > 100;
    const tone = capaianTone(percent);
    const active = selected !== null && value === selected;
    const dimmed = selected !== null && !active;
    const label = `${over ? "▲" : ""}${formatPercent(percent)}`;
    const width = label.length * 5.8 + 12;
    const x = Number(props.x);
    const y = Number(props.y);

    return (
      <g opacity={dimmed ? 0.45 : 1}>
        <text
          x={x}
          y={y}
          dy={12}
          textAnchor="middle"
          fontSize={12}
          fontWeight={active ? 700 : 400}
          fill={active ? "#0f172a" : "#475569"}
        >
          {formatRegionalLabel(value)}
        </text>
        <rect
          x={x - width / 2}
          y={y + 19}
          width={width}
          height={16}
          rx={8}
          fill={tone.background}
        />
        <text
          x={x}
          y={y + 27}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={10}
          fontWeight={600}
          fill={tone.text}
        >
          {label}
        </text>
      </g>
    );
  }
  return SerapanTick;
}

function CustomTooltip({
  active,
  payload,
  label,
  data,
}: ChartTooltipProps & { data: BiayaRegionalDatum[] }) {
  if (!active || !payload?.length) {
    return null;
  }

  const datum = data.find((item) => item.regional === label);
  const over = datum ? isOverTarget(datum.realisasi, datum.target) : false;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-lg">
      <div className="mb-2 flex items-center gap-2">
        <p className="text-sm font-semibold text-slate-800">
          {formatEntityName(String(label))}
        </p>
        {over && <OverBadge label="Melebihi RKAP" />}
      </div>

      <div className="space-y-1.5">
        {payload.map((item) => (
          <div
            key={item.dataKey}
            className="flex items-center justify-between gap-6 text-xs"
          >
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor:
                    over && item.dataKey === "realisasi"
                      ? OVER_COLOR
                      : item.color,
                }}
              />

              <span className="text-slate-500">{item.name}</span>
            </div>

            <span className="font-medium text-slate-800">
              {formatRupiah(item.value ?? 0)}
            </span>
          </div>
        ))}
      </div>

      {datum && (
        <div className="mt-2 flex items-center justify-between gap-6 border-t border-slate-100 pt-2 text-xs font-semibold">
          <span className="text-slate-600">Serapan RKAP</span>
          <SerapanBadge percent={capaian(datum.realisasi, datum.target)} />
        </div>
      )}
    </div>
  );
}

type Dasar = "peserta" | "alokasi";

const DASAR_TABS: { value: Dasar; label: string }[] = [
  { value: "peserta", label: "Per Regional Peserta" },
  { value: "alokasi", label: "Per Alokasi Laporan" },
];

const DASAR_KETERANGAN: Record<Dasar, string> = {
  peserta:
    "Biaya laporan PSDM dan PLDP dibagi ke regional asal tiap peserta. Kegiatan lain ikut entitas bebannya.",
  alokasi:
    "Seluruh biaya laporan PSDM masuk ke Alokasi Biaya laporannya (kosong = Head Office), PLDP ke Head Office. Kegiatan lain ikut entitas bebannya.",
};

export function RegionalCostChart() {
  const { biayaPerRegional, biayaPerAlokasi } = useDashboard();
  const [dasar, setDasar] = useState<Dasar>("peserta");
  const data = dasar === "peserta" ? biayaPerRegional : biayaPerAlokasi;
  const [selectedRegional, setSelectedRegional] = useState<string | null>(null);

  const selectedData = data.find((item) => item.regional === selectedRegional);

  // Bar entity yang dipilih tetap terang, lainnya dipudarkan. Realisasi yang
  // melebihi anggaran tetap oranye.
  const barShape = (kind: "target" | "realisasi") =>
    function BiayaBar(props: BarShapeProps) {
      const datum = props.payload as BiayaRegionalDatum | undefined;
      const over =
        kind === "realisasi" &&
        datum !== undefined &&
        isOverTarget(datum.realisasi, datum.target);
      const dimmed =
        selectedRegional !== null && datum?.regional !== selectedRegional;
      return (
        <Rectangle
          {...props}
          fill={over ? OVER_COLOR : props.fill}
          fillOpacity={dimmed ? DIMMED_OPACITY : 1}
        />
      );
    };

  return (
    <div className="w-full">
      <div className="mb-4 flex flex-col gap-2">
        <TabBar tabs={DASAR_TABS} value={dasar} onChange={setDasar} />
        <p className="text-xs text-slate-500">{DASAR_KETERANGAN[dasar]}</p>
      </div>
      <OverTargetNotice
        subject="RKAP"
        hint="Bar oranye = realisasi di atas RKAP."
        items={data.map((item) => ({
          label: formatEntityName(item.regional),
          realisasi: item.realisasi,
          target: item.target,
        }))}
      />
      <ChartLegend
        items={[
          { color: COLORS.target, label: BIAYA_SERIES.target.name },
          { color: COLORS.realisasi, label: "Realisasi" },
          { color: OVER_COLOR, label: "Melebihi RKAP" },
        ]}
      />
      <p className="mb-1 text-right text-[11px] text-slate-500">
        Persentase di bawah nama entitas = serapan RKAP (realisasi ÷ RKAP).
      </p>

      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            barCategoryGap="25%"
            margin={{
              top: 20,
              right: 10,
              left: -20,
              bottom: 0,
            }}
            // sesuai bar/kategori yang diklik user
            onClick={(state) => {
              if (state && typeof state.activeLabel === "string") {
                setSelectedRegional((prev) =>
                  prev === state.activeLabel
                    ? null
                    : (state.activeLabel as string),
                );
              }
            }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e2e8f0"
            />

            <XAxis
              dataKey="regional"
              axisLine={false}
              tickLine={false}
              height={44}
              interval={0}
              tick={serapanTick(data, selectedRegional)}
            />

            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{
                fontSize: 11,
                fill: "#475569",
              }}
              tickFormatter={formatAxisTick}
            />

            <Tooltip
              content={<CustomTooltip data={data} />}
              cursor={{
                fill: "#f8fafc",
              }}
            />

            <Bar
              dataKey="target"
              name={BIAYA_SERIES.target.name}
              fill={COLORS.target}
              radius={[0, 0, 0, 0]}
              cursor="pointer"
              shape={barShape("target")}
            >
              <LabelList
                dataKey="target"
                position="top"
                fontSize={10}
                fill="#334155"
                formatter={(value) => formatCompact(Number(value))}
              />
            </Bar>

            <Bar
              dataKey="realisasi"
              name="Realisasi"
              fill={COLORS.realisasi}
              radius={[0, 0, 0, 0]}
              cursor="pointer"
              shape={barShape("realisasi")}
            >
              <LabelList
                dataKey="realisasi"
                position="top"
                fontSize={10}
                fill="#334155"
                formatter={(value) => formatCompact(Number(value))}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Panel rincian, muncul kalau ada regional yang diklik */}
      {selectedData && (
        <BreakdownPanel
          title={formatEntityName(selectedData.regional)}
          items={selectedData.detail}
          onClose={() => setSelectedRegional(null)}
        />
      )}
    </div>
  );
}
