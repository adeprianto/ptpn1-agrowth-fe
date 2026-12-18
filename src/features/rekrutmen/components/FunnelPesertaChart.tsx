"use client";

import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatNumber } from "@/lib/format";
import { formatPersen, type TahapanRekrutmen } from "../model/rekrutmen";

const HIJAU = "#009966";
/** Emas tua (secondary-400): tahapan yang pesertanya justru bertambah */
const EMAS = "#e8a800";

/**
 * Penyusutan peserta dari tahap ke tahap. Batang horizontal supaya nama
 * tahapan yang panjang tetap terbaca.
 */
export function FunnelPesertaChart({ tahapan }: { tahapan: TahapanRekrutmen[] }) {
  const data = tahapan.map((item) => ({ ...item, label: `${item.urutan}. ${item.nama}` }));

  return (
    <ResponsiveContainer width="100%" height={Math.max(120, data.length * 44 + 16)}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 8, right: 72, bottom: 8, left: 0 }}
        // nama dan isi grafik untuk pembaca layar (svg-nya role="application")
        title="Penyusutan peserta per tahapan"
        aria-label="Grafik penyusutan peserta per tahapan"
        desc={data.map((row) => `${row.label}: ${formatNumber(row.peserta)} orang`).join("; ")}
      >
        <XAxis type="number" hide domain={[0, "dataMax"]} />
        <YAxis
          type="category"
          dataKey="label"
          width={168}
          tick={{ fontSize: 12, fill: "#334155" }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          cursor={{ fill: "#f1f5f9" }}
          contentStyle={{ borderRadius: 12, fontSize: 12 }}
          formatter={(value) => [`${formatNumber(Number(value))} orang`, "Peserta"]}
          labelFormatter={(label, payload) => {
            const row = payload?.[0]?.payload as TahapanRekrutmen | undefined;
            if (!row || row.persenLolos === null) return label;
            return `${label} · ${formatPersen(row.persenLolos)} dari tahap sebelumnya`;
          }}
        />
        <Bar dataKey="peserta" radius={[0, 4, 4, 0]} maxBarSize={28}>
          {data.map((item) => (
            <Cell key={item.id} fill={item.melebihiSebelumnya ? EMAS : HIJAU} />
          ))}
          <LabelList
            dataKey="peserta"
            position="right"
            formatter={(value) => formatNumber(Number(value))}
            style={{ fontSize: 12, fill: "#334155", fontVariantNumeric: "tabular-nums" }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
