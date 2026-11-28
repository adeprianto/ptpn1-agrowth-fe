"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardHeader } from "@/components/ui";
import type { ChartTooltipProps } from "@/features/dashboard/components/charts/chartTooltip";
import type { OnboardingSummary } from "../../types/onboarding";
import {
  RECRUITMENT_COLORS,
  RECRUITMENT_LABELS,
} from "../shared/RecruitmentBadge";

const AXIS_TICK = { fontSize: 12, fill: "#64748b" }; // slate-500
const GRID_STROKE = "#e2e8f0"; // slate-200

/** Batas atas sumbu: bilangan bulat genap di atas nilai terbesar, supaya garis tidak menempel tepi. */
function niceMax(max: number): number {
  if (max < 4) return 4;
  return Math.ceil((max + 1) / 2) * 2;
}

function ChartTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((sum, item) => sum + Number(item.value ?? 0), 0);

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-lg">
      <p className="mb-2 text-sm font-semibold text-slate-800">{label}</p>
      <div className="space-y-1.5">
        {payload.map((item) => (
          <div
            key={String(item.dataKey)}
            className="flex items-center justify-between gap-6 text-xs"
          >
            <span className="flex items-center gap-2 text-slate-500">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              {item.name}
            </span>
            <span className="font-medium tabular-nums text-slate-800">
              {item.value} CKP
            </span>
          </div>
        ))}
      </div>
      {payload.length > 1 && (
        <div className="mt-2 flex justify-between gap-6 border-t border-slate-100 pt-2 text-xs font-semibold text-slate-800">
          <span>Total</span>
          <span className="tabular-nums">{total} CKP</span>
        </div>
      )}
    </div>
  );
}

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="mt-4 flex h-56 items-center justify-center rounded-xl bg-slate-50 px-6 text-center text-sm text-slate-500">
      {message}
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-xs text-slate-500">
      <span
        className="h-2.5 w-2.5 rounded-full"
        style={{ backgroundColor: color }}
      />
      {label}
    </span>
  );
}

/** CKP per bidang saat ini: batang mendatar, internal dan eksternal ditumpuk. */
export function FieldChart({ data }: { data: OnboardingSummary["by_field"] }) {
  const rows = [...data].sort(
    (a, b) => b.internal + b.eksternal - (a.internal + a.eksternal),
  );
  const max = niceMax(
    Math.max(0, ...rows.map((r) => r.internal + r.eksternal)),
  );

  return (
    <Card>
      <CardHeader
        title="CKP per bidang saat ini"
        description="Diurutkan dari bidang dengan CKP terbanyak"
        action={
          <div className="flex items-center gap-3">
            <LegendDot
              color={RECRUITMENT_COLORS.internal}
              label={RECRUITMENT_LABELS.internal}
            />
            <LegendDot
              color={RECRUITMENT_COLORS.eksternal}
              label={RECRUITMENT_LABELS.eksternal}
            />
          </div>
        }
      />
      {rows.length === 0 ? (
        <ChartEmpty message="Belum ada CKP yang punya bidang di batch ini." />
      ) : (
        <div
          className="mt-4"
          style={{ height: Math.max(200, rows.length * 44 + 40) }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 0, right: 16, bottom: 0, left: 0 }}
              barSize={20}
            >
              <CartesianGrid horizontal={false} stroke={GRID_STROKE} />
              <XAxis
                type="number"
                domain={[0, max]}
                allowDecimals={false}
                tickCount={5}
                axisLine={false}
                tickLine={false}
                tick={AXIS_TICK}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={148}
                axisLine={false}
                tickLine={false}
                tick={{ ...AXIS_TICK, fill: "#334155" }}
              />
              <Tooltip
                cursor={{ fill: "#f8fafc" }}
                content={<ChartTooltip />}
              />
              <Bar
                dataKey="internal"
                name={RECRUITMENT_LABELS.internal}
                stackId="ckp"
                fill={RECRUITMENT_COLORS.internal}
              />
              <Bar
                dataKey="eksternal"
                name={RECRUITMENT_LABELS.eksternal}
                stackId="ckp"
                fill={RECRUITMENT_COLORS.eksternal}
                radius={[0, 0, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

/** Lokasi pengangkatan per regional: batang tegak, satu seri. */
export function AppointmentByRegionalChart({
  data,
  filled,
  total,
}: {
  data: OnboardingSummary["appointment_by_regional"];
  /** CKP yang lokasi pengangkatannya sudah terisi */
  filled: number;
  total: number;
}) {
  const rows = data.map((d) => ({ label: d.regional.name, count: d.count }));
  const max = niceMax(Math.max(0, ...rows.map((r) => r.count)));

  return (
    <Card>
      <CardHeader
        title="Pengangkatan per regional"
        description={`${filled} dari ${total} CKP sudah punya lokasi pengangkatan`}
      />
      {rows.length === 0 ? (
        <ChartEmpty message="Belum ada lokasi pengangkatan di batch ini." />
      ) : (
        <div className="mt-4 h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows}
              margin={{ top: 20, right: 8, bottom: 0, left: -16 }}
              barSize={36}
            >
              <CartesianGrid vertical={false} stroke={GRID_STROKE} />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={AXIS_TICK}
                interval={0}
              />
              <YAxis
                domain={[0, max]}
                allowDecimals={false}
                tickCount={5}
                axisLine={false}
                tickLine={false}
                tick={AXIS_TICK}
              />
              <Tooltip
                cursor={{ fill: "#f8fafc" }}
                content={<ChartTooltip />}
              />
              <Bar
                dataKey="count"
                name="Pengangkatan"
                fill="#009966"
                radius={[0, 0, 0, 0]}
              >
                <LabelList
                  dataKey="count"
                  position="top"
                  style={{ fontSize: 12, fill: "#334155" }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
