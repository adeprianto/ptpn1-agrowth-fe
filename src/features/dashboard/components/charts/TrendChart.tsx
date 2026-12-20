"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type DotItemDotProps,
  type LabelProps,
} from "recharts";
import { formatCompact } from "./format";
import { type TrendPoint } from "./dashboardConstants";
import {
  ChartLegend,
  OVER_COLOR,
  OverBadge,
  OverTargetNotice,
  SerapanBadge,
  capaian,
  isOverTarget,
} from "./overTarget";
import { highlightTick } from "./overTargetBarShape";

/** "bulanan" = nilai di bulan itu saja, "kumulatif" = Jan s/d bulan itu */
export type TrendMode = "bulanan" | "kumulatif";

const MODE_OPTIONS: { value: TrendMode; label: string }[] = [
  { value: "bulanan", label: "Bulan Ini" },
  { value: "kumulatif", label: "Sampai Bulan Ini" },
];

export interface TrendSeriesStyle {
  name: string;
  color: string;
  /** Warna teks di dalam pil label nilai */
  labelText: string;
}

const SELECT_CLASS =
  "rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20";

/**
 * Titik garis. Bulan terpilih diperbesar dengan cincin; realisasi yang
 * melebihi RKAP berwarna oranye. Saat ada bulan terpilih, titik lain
 * dipudarkan.
 */
function renderDot(
  { cx, cy, payload, index }: DotItemDotProps,
  color: string,
  selected: string | null,
  markOver: boolean,
) {
  const datum = payload as TrendPoint | undefined;
  const active = selected !== null && datum?.bulan === selected;
  const dimmed = selected !== null && !active;
  const over =
    markOver &&
    datum !== undefined &&
    isOverTarget(datum.realisasi, datum.target);
  const fill = over ? OVER_COLOR : color;

  if (active) {
    return (
      <g key={index}>
        <circle cx={cx} cy={cy} r={9} fill={fill} fillOpacity={0.2} />
        <circle
          cx={cx}
          cy={cy}
          r={5.5}
          fill={fill}
          stroke="#fff"
          strokeWidth={2}
        />
      </g>
    );
  }
  return (
    <circle
      key={index}
      cx={cx}
      cy={cy}
      r={over ? 5 : 3}
      fill={fill}
      fillOpacity={dimmed ? 0.35 : 1}
      stroke={over ? "#fff" : undefined}
      strokeWidth={over ? 1.5 : undefined}
    />
  );
}

/**
 * Label nilai berbentuk pil berwarna seri, supaya label RKAP & realisasi
 * tidak tertukar. RKAP di atas titik, realisasi di bawah titik. Label bulan
 * yang tidak dipilih dipudarkan.
 */
function renderPill(
  { x, y, value, index }: LabelProps,
  series: TrendSeriesStyle,
  placement: "above" | "below",
  dimmed: (index: number | undefined) => boolean,
) {
  if (x === undefined || y === undefined || value === undefined) return null;
  const label = formatCompact(Number(value));
  const width = label.length * 5.6 + 10;
  const height = 15;
  const cx = Number(x);
  const top = placement === "above" ? Number(y) - height - 6 : Number(y) + 6;
  return (
    <g opacity={dimmed(index) ? 0.35 : 1}>
      <rect
        x={cx - width / 2}
        y={top}
        width={width}
        height={height}
        rx={7.5}
        fill={series.color}
      />
      <text
        x={cx}
        y={top + height / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={9.5}
        fontWeight={600}
        fill={series.labelText}
      >
        {label}
      </text>
    </g>
  );
}

interface CustomTooltipProps<T extends TrendPoint> {
  active?: boolean;
  payload?: { payload?: T }[];
  label?: string | number;
  mode: TrendMode;
  series: { target: TrendSeriesStyle; realisasi: TrendSeriesStyle };
  formatValue: (value: number) => string;
  extra?: (datum: T) => ReactNode;
  clickable: boolean;
}

function CustomTooltip<T extends TrendPoint>({
  active,
  payload,
  label,
  mode,
  series,
  formatValue,
  extra,
  clickable,
}: CustomTooltipProps<T>) {
  const datum = payload?.[0]?.payload;
  if (!active || !datum) return null;
  const over = isOverTarget(datum.realisasi, datum.target);

  const rows = [
    { ...series.target, value: datum.target },
    {
      ...series.realisasi,
      color: over ? OVER_COLOR : series.realisasi.color,
      value: datum.realisasi,
    },
  ];

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-lg">
      <div className="mb-2 flex items-center gap-2">
        <p className="text-sm font-semibold text-slate-800">
          {mode === "kumulatif" ? `Jan s/d ${label}` : label}
        </p>
        {over && <OverBadge label="Melebihi RKAP" />}
      </div>
      <div className="space-y-1.5">
        {rows.map((row) => (
          <div
            key={row.name}
            className="flex items-center justify-between gap-6 text-xs"
          >
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: row.color }}
              />
              <span className="text-slate-500">{row.name}</span>
            </div>
            <span className="font-medium text-slate-800">
              {formatValue(row.value)}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between gap-6 border-t border-slate-100 pt-2 text-xs font-semibold">
        <span className="text-slate-600">Capaian RKAP</span>
        <SerapanBadge percent={capaian(datum.realisasi, datum.target)} />
      </div>
      {extra && (
        <div className="mt-2 border-t border-slate-100 pt-2">
          {extra(datum)}
        </div>
      )}
      {clickable && (
        <p className="mt-2 text-[11px] text-slate-500">
          Klik untuk lihat rincian
        </p>
      )}
    </div>
  );
}

interface TrendChartProps<T extends TrendPoint, E extends string> {
  /** Data per bulan (bukan kumulatif) untuk tiap pilihan entity */
  dataByEntity: Record<E, T[]>;
  entityOptions: readonly { value: E; label: string }[];
  defaultEntity: E;
  /** Jumlahkan dua titik, dipakai untuk mode "Sampai Bulan Ini" */
  accumulate: (prev: T, current: T) => T;
  series: { target: TrendSeriesStyle; realisasi: TrendSeriesStyle };
  /** Format nilai lengkap di tooltip, mis. Rupiah atau "12 Orang" */
  formatValue: (value: number) => string;
  /** Isi tambahan di bawah tooltip, mis. rincian Karpim/Karpel */
  tooltipExtra?: (datum: T) => ReactNode;
  /** Kalau diisi, bulan bisa diklik untuk membuka panel rincian */
  renderDetail?: (datum: T, title: string, onClose: () => void) => ReactNode;
}

/**
 * Tren RKAP vs realisasi per bulan, dengan pilihan entity dan mode
 * "Bulan Ini" (nilai bulan itu) atau "Sampai Bulan Ini" (kumulatif).
 */
export function TrendChart<T extends TrendPoint, E extends string>({
  dataByEntity,
  entityOptions,
  defaultEntity,
  accumulate,
  series,
  formatValue,
  tooltipExtra,
  renderDetail,
}: TrendChartProps<T, E>) {
  const [entity, setEntity] = useState<E>(defaultEntity);
  const [mode, setMode] = useState<TrendMode>("bulanan");
  const [selectedBulan, setSelectedBulan] = useState<string | null>(null);

  const data = useMemo(() => {
    const monthly = dataByEntity[entity];
    if (mode === "bulanan") return monthly;
    return monthly.reduce<T[]>(
      (rows, row) => [
        ...rows,
        rows.length ? accumulate(rows[rows.length - 1], row) : row,
      ],
      [],
    );
  }, [dataByEntity, entity, mode, accumulate]);

  const clickable = renderDetail !== undefined;
  const entityLabel =
    entityOptions.find((option) => option.value === entity)?.label ?? entity;
  const selectedData = data.find((item) => item.bulan === selectedBulan);
  const periodLabel = (bulan: string) =>
    mode === "kumulatif" ? `Jan s/d ${bulan}` : bulan;
  const isDimmed = (index: number | undefined) =>
    selectedBulan !== null &&
    index !== undefined &&
    data[index]?.bulan !== selectedBulan;

  function handleEntityChange(value: E) {
    setEntity(value);
    setSelectedBulan(null); // rincian bulan lama tidak relevan untuk entity baru
  }

  return (
    <div className="w-full">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <ChartLegend
          items={[
            { color: series.target.color, label: series.target.name },
            { color: series.realisasi.color, label: series.realisasi.name },
            { color: OVER_COLOR, label: "Melebihi RKAP" },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as TrendMode)}
            aria-label="Pilih periode"
            className={SELECT_CLASS}
          >
            {MODE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            value={entity}
            onChange={(e) => handleEntityChange(e.target.value as E)}
            aria-label="Pilih entitas"
            className={SELECT_CLASS}
          >
            {entityOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="mb-2 text-[11px] text-slate-500">
        {mode === "bulanan"
          ? "Nilai di tiap bulan saja."
          : "Nilai akumulasi dari Januari sampai bulan tersebut."}
      </p>

      <OverTargetNotice
        subject="RKAP"
        hint="Titik oranye = realisasi di atas RKAP."
        items={data.map((item) => ({
          label: periodLabel(item.bulan),
          realisasi: item.realisasi,
          target: item.target,
        }))}
      />

      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 28, right: 24, left: 0, bottom: 10 }}
            style={clickable ? { cursor: "pointer" } : undefined}
            onClick={(state) => {
              if (
                clickable &&
                state &&
                typeof state.activeLabel === "string"
              ) {
                const label = state.activeLabel;
                setSelectedBulan((prev) => (prev === label ? null : label));
              }
            }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e2e8f0"
            />
            <XAxis
              dataKey="bulan"
              axisLine={false}
              tickLine={false}
              padding={{ left: 20, right: 20 }}
              tick={highlightTick(selectedBulan)}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "#94a3b8" }}
              tickFormatter={formatCompact}
            />
            <Tooltip
              content={
                <CustomTooltip<T>
                  mode={mode}
                  series={series}
                  formatValue={formatValue}
                  extra={tooltipExtra}
                  clickable={clickable}
                />
              }
            />

            {/* Penanda bulan yang sedang dilihat rinciannya */}
            {selectedBulan && (
              <ReferenceLine
                x={selectedBulan}
                stroke="#0f172a"
                strokeOpacity={0.35}
                strokeWidth={2}
              />
            )}

            <Line
              type="monotone"
              dataKey="target"
              name={series.target.name}
              stroke={series.target.color}
              strokeWidth={2.5}
              dot={(props) =>
                renderDot(props, series.target.color, selectedBulan, false)
              }
              activeDot={{ r: 5 }}
            >
              <LabelList
                dataKey="target"
                content={(props) =>
                  renderPill(props, series.target, "above", isDimmed)
                }
              />
            </Line>
            <Line
              type="monotone"
              dataKey="realisasi"
              name={series.realisasi.name}
              stroke={series.realisasi.color}
              strokeWidth={2.5}
              dot={(props) =>
                renderDot(props, series.realisasi.color, selectedBulan, true)
              }
              activeDot={{ r: 5 }}
            >
              <LabelList
                dataKey="realisasi"
                content={(props) =>
                  renderPill(props, series.realisasi, "below", isDimmed)
                }
              />
            </Line>
          </LineChart>
        </ResponsiveContainer>
      </div>

      {selectedData &&
        renderDetail?.(
          selectedData,
          `${entityLabel}, ${periodLabel(selectedData.bulan)}`,
          () => setSelectedBulan(null),
        )}
    </div>
  );
}
