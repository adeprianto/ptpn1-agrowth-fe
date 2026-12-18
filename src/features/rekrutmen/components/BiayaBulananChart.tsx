"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatNumber, formatRupiah } from "@/lib/format";
import type { RingkasanRekrutmen } from "../model/rekrutmen";

/** 12.500.000 -> "12,5 jt" untuk sumbu Y yang sempit. */
function singkat(value: number) {
  if (value >= 1_000_000_000) return `${formatNumber(Math.round(value / 100_000_000) / 10)} M`;
  if (value >= 1_000_000) return `${formatNumber(Math.round(value / 100_000) / 10)} jt`;
  return formatNumber(value);
}

/** Biaya tahapan rekrutmen per bulan (bulan dari tanggal mulai tahapan). */
export function BiayaBulananChart({ data }: { data: RingkasanRekrutmen["perBulan"] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart
        data={data}
        margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
        // nama dan isi grafik untuk pembaca layar (svg-nya role="application")
        title="Biaya rekrutmen per bulan"
        aria-label="Grafik biaya rekrutmen per bulan"
        desc={data.filter((row) => row.biaya > 0).map((row) => `${row.label}: ${formatRupiah(row.biaya)}`).join("; ")}
      >
        <CartesianGrid vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
        <YAxis
          width={56}
          tick={{ fontSize: 12, fill: "#64748b" }}
          axisLine={false}
          tickLine={false}
          tickFormatter={singkat}
        />
        <Tooltip
          cursor={{ fill: "#f1f5f9" }}
          contentStyle={{ borderRadius: 12, fontSize: 12 }}
          formatter={(value) => [formatRupiah(Number(value)), "Biaya"]}
          labelFormatter={(label, payload) => {
            const row = payload?.[0]?.payload as RingkasanRekrutmen["perBulan"][number] | undefined;
            return row ? `${label} · ${row.tahapan} tahapan` : label;
          }}
        />
        <Bar dataKey="biaya" fill="#009966" radius={[4, 4, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  );
}
