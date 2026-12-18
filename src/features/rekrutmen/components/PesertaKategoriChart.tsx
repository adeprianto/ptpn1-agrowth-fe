"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardHeader, TabBar, type TabItem } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import type { KelompokPeserta, RingkasanRekrutmen } from "../model/rekrutmen";

type Kategori = "bidang" | "entitas";

const KATEGORI_TABS: TabItem<Kategori>[] = [
  { value: "bidang", label: "Bidang" },
  { value: "entitas", label: "Entitas" },
];

const WARNA_AWAL = "#99d6c2";
const WARNA_LOLOS = "#009966";
const AXIS_TICK = { fontSize: 12, fill: "#64748b" };

/** Nama entitas bisa panjang; dipotong supaya sumbu Y tidak memakan lebar grafik. */
function potong(label: string) {
  return label.length > 22 ? `${label.slice(0, 21)}…` : label;
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-xs text-slate-500">
      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}

interface TooltipProps {
  active?: boolean;
  payload?: { payload: KelompokPeserta }[];
}

function KategoriTooltip({ active, payload }: TooltipProps) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs shadow-lg">
      <p className="mb-2 text-sm font-semibold text-slate-800">{row.label}</p>
      <div className="space-y-1.5">
        <p className="flex justify-between gap-6">
          <span className="text-slate-500">Peserta Awal</span>
          <span className="font-medium tabular-nums text-slate-800">{formatNumber(row.pesertaAwal)} orang</span>
        </p>
        <p className="flex justify-between gap-6">
          <span className="text-slate-500">Lolos Akhir</span>
          <span className="font-medium tabular-nums text-slate-800">{formatNumber(row.lolosAkhir)} orang</span>
        </p>
        <p className="flex justify-between gap-6 border-t border-slate-100 pt-1.5">
          <span className="text-slate-500">Program</span>
          <span className="tabular-nums text-slate-800">{formatNumber(row.program)}</span>
        </p>
      </div>
    </div>
  );
}

/**
 * Peserta awal (tahapan pertama) dan lolos akhir (tahapan terakhir) per bidang
 * atau per entitas tujuan, satu tahun. Data dari ringkasan yang sudah dimuat.
 */
export function PesertaKategoriChart({ ringkasan }: { ringkasan: RingkasanRekrutmen }) {
  const [kategori, setKategori] = useState<Kategori>("bidang");
  const rows = kategori === "bidang" ? ringkasan.perBidang : ringkasan.perEntitas;
  const adaPeserta = rows.some((row) => row.pesertaAwal > 0 || row.lolosAkhir > 0);

  return (
    <Card>
      <CardHeader
        title={`Peserta per ${kategori === "bidang" ? "Bidang" : "Entitas Tujuan"}`}
        description="Peserta tahapan pertama dan tahapan terakhir tiap program"
        action={<TabBar tabs={KATEGORI_TABS} value={kategori} onChange={setKategori} />}
      />

      {!adaPeserta ? (
        <div className="mt-4 flex h-52 items-center justify-center rounded-xl bg-slate-50 px-6 text-center text-sm text-slate-500">
          Belum ada program yang punya tahapan berpeserta di tahun ini.
        </div>
      ) : (
        <>
          <div className="mt-3 flex items-center gap-4">
            <Legend color={WARNA_AWAL} label="Peserta Awal" />
            <Legend color={WARNA_LOLOS} label="Lolos Akhir" />
          </div>
          <div className="mt-2" style={{ height: Math.max(200, rows.length * 56 + 32) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={rows}
                layout="vertical"
                margin={{ top: 0, right: 16, bottom: 0, left: 0 }}
                barGap={2}
                // nama dan isi grafik untuk pembaca layar (svg-nya role="application")
                title={`Peserta awal dan lolos akhir per ${kategori === "bidang" ? "bidang" : "entitas tujuan"}`}
                aria-label={`Grafik peserta awal dan lolos akhir per ${kategori === "bidang" ? "bidang" : "entitas tujuan"}`}
                desc={rows
                  .map((row) => `${row.label}: ${formatNumber(row.pesertaAwal)} awal, ${formatNumber(row.lolosAkhir)} lolos`)
                  .join("; ")}
              >
                <CartesianGrid horizontal={false} stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={AXIS_TICK}
                  tickFormatter={(value: number) => formatNumber(value)}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={156}
                  axisLine={false}
                  tickLine={false}
                  tick={{ ...AXIS_TICK, fill: "#334155" }}
                  tickFormatter={potong}
                />
                <Tooltip cursor={{ fill: "#f8fafc" }} content={<KategoriTooltip />} />
                <Bar dataKey="pesertaAwal" name="Peserta Awal" fill={WARNA_AWAL} radius={[0, 4, 4, 0]} barSize={14} />
                <Bar dataKey="lolosAkhir" name="Lolos Akhir" fill={WARNA_LOLOS} radius={[0, 4, 4, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </Card>
  );
}