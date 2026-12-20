import type { ReactNode } from "react";
import { SlidingNumber } from "@/components/ui";
import { BudgetBreakdown } from "./BudgetBreakdown";
import { MiniTable, Stacked } from "./MiniTable";
import { CapaianValue, capaian } from "./charts/overTarget";
import { formatNumber, formatRupiah } from "@/lib/format";
import { formatMiliar, formatPercent, percentOf } from "./charts/format";
import {
  LEVELS,
  LEVEL_COLORS,
  PESERTA_SERIES,
  formatEntityName,
  levelKey,
  levelLabel,
  type JamDatum,
  type Level,
} from "./charts/dashboardConstants";
import { useDashboard } from "./DashboardDataContext";

// hijau realisasi biaya (primary-700), sama dengan BIAYA_SERIES
const GAUGE_COLOR = "#007a55";
const JAM_COLOR = "#d09600"; // Jam = emas (secondary-500)

const sumBy = <T,>(items: T[], value: (item: T) => number) =>
  items.reduce((sum, item) => sum + value(item), 0);

const formatDecimal = (value: number, digits: number) =>
  value.toLocaleString("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

function LevelName({ level }: { level: Level }) {
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap">
      {/* Titik warna disembunyikan di layar sempit supaya tabel muat */}
      <span
        className="hidden h-2 w-2 shrink-0 rounded-full xl:inline-block"
        style={{ backgroundColor: LEVEL_COLORS[level] }}
      />
      {levelLabel(level)}
    </span>
  );
}

// Jam realisasi per level BOD, dijumlah dari seluruh entity
const jamPerLevel = (jamPerRegional: JamDatum[], level: Level) =>
  sumBy(jamPerRegional, (row) => row[levelKey(level)]);

function SummaryCard({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-xs text-slate-500">
        {eyebrow}
      </p>
      <h3 className="mt-0.5 text-sm font-semibold text-slate-900">{title}</h3>
      {/* @container: isi kartu menyesuaikan lebar kartu, bukan lebar layar */}
      <div className="@container mt-4 flex flex-1 flex-col">{children}</div>
    </div>
  );
}

/** Setengah lingkaran + jarum. Arc dikunci 0–100%, teks tetap angka asli. */
function NeedleGauge({ percent }: { percent: number }) {
  const clamped = Math.min(Math.max(percent, 0), 100);

  return (
    <div className="relative mx-auto w-full max-w-[220px]">
      <svg viewBox="0 0 200 112" className="w-full">
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={14}
        />
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke={GAUGE_COLOR}
          strokeWidth={14}
          pathLength={100}
          strokeDasharray={`${clamped} 100`}
        />
        {/* Jarum digambar menunjuk ke kiri (0%), lalu diputar searah jarum jam */}
        <g transform={`rotate(${clamped * 1.8} 100 100)`}>
          <line
            x1={100}
            y1={100}
            x2={38}
            y2={100}
            stroke="#1e293b"
            strokeWidth={3}
            strokeLinecap="round"
          />
        </g>
        <circle cx={100} cy={100} r={6} fill="#1e293b" />
      </svg>
      <div className="mt-1 text-center">
        <p className="text-lg font-bold text-slate-800">
          <SlidingNumber value={percent} format={formatPercent} />
        </p>
        <p className="text-[11px] text-slate-500">dari RKAP terpakai</p>
      </div>
    </div>
  );
}

function BudgetSummaryCard() {
  const { ringkasanBiaya, TAHUN_ANGGARAN } = useDashboard();
  const { anggaran, realisasi, entityTertinggi } = ringkasanBiaya;

  return (
    <SummaryCard eyebrow="Keuangan RKAP" title="Konsolidasi Biaya Pengembangan">
      <NeedleGauge percent={percentOf(realisasi, anggaran)} />

      <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg bg-slate-50 p-3 @[16rem]:grid-cols-2">
        <div>
          <p className="text-[11px] text-slate-500">Realisasi Penyerapan</p>
          <p className="mt-0.5 text-sm font-bold text-slate-800">
            <SlidingNumber value={realisasi} format={formatMiliar} />
          </p>
          <p className="whitespace-nowrap text-[11px] text-slate-500">
            {formatRupiah(realisasi)}
          </p>
        </div>
        <div className="@[16rem]:text-right">
          <p className="text-[11px] text-slate-500">RKAP</p>
          <p className="mt-0.5 text-sm font-bold text-slate-800">
            <SlidingNumber value={anggaran} format={formatMiliar} />
          </p>
          <p className="whitespace-nowrap text-[11px] text-slate-500">
            {formatRupiah(anggaran)}
          </p>
        </div>
      </div>

      <div className="space-y-2 pt-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-800" />
            <span className="text-slate-500">Sisa RKAP {TAHUN_ANGGARAN}</span>
          </div>
          <span className="ml-auto whitespace-nowrap font-semibold text-slate-800">
            {formatRupiah(anggaran - realisasi)}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-primary-600" />
            <span className="text-slate-500">Penyerap tertinggi</span>
          </div>
          <span className="ml-auto whitespace-nowrap font-semibold text-slate-800">
            {entityTertinggi
              ? `${formatEntityName(entityTertinggi.regional)} (${formatMiliar(entityTertinggi.realisasi)})`
              : "-"}
          </span>
        </div>
      </div>
    </SummaryCard>
  );
}

/** Tabel rincian biaya per HO/regional & per kategori, di samping kartu RKAP */
function BudgetBreakdownCard() {
  return (
    <SummaryCard
      eyebrow="Keuangan RKAP"
      title="Rincian RKAP & Realisasi per HO/Regional dan Kategori"
    >
      <BudgetBreakdown />
    </SummaryCard>
  );
}

function ParticipantSummaryCard() {
  const { pesertaPerRegional } = useDashboard();
  const total = sumBy(pesertaPerRegional, (row) => row.total);
  const karpim = sumBy(pesertaPerRegional, (row) => row.karpim);
  const karpel = sumBy(pesertaPerRegional, (row) => row.karpel);

  const perLevel = LEVELS.map((level) => ({
    level,
    value: sumBy(pesertaPerRegional, (row) => row[levelKey(level)]),
  }));
  // Dua level dengan peserta terbanyak, ditampilkan urut level
  const dominan = [...perLevel]
    .sort((a, b) => b.value - a.value)
    .slice(0, 2)
    .sort((a, b) => a.level - b.level);
  const dominanShare = percentOf(
    sumBy(dominan, (item) => item.value),
    total,
  );

  const segments = [
    { ...PESERTA_SERIES.karpim, value: karpim },
    { ...PESERTA_SERIES.karpel, value: karpel },
  ];

  return (
    <SummaryCard eyebrow="Kepesertaan" title="Konsolidasi Peserta Pelatihan">
      <p className="text-[11px] text-slate-500">Cakupan Karyawan Terlatih</p>
      <p className="text-2xl font-bold text-slate-800">
        <SlidingNumber value={total} />
      </p>

      <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-slate-200">
        {segments.map((segment) => (
          <div
            key={segment.name}
            style={{
              width: `${percentOf(segment.value, total)}%`,
              backgroundColor: segment.color,
            }}
          />
        ))}
      </div>
      <div className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-[11px] text-slate-500">
        {segments.map((segment) => (
          <span key={segment.name} className="flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: segment.color }}
            />
            {segment.name}: {formatNumber(segment.value)} (
            {formatPercent(percentOf(segment.value, total))})
          </span>
        ))}
      </div>

      <div className="mt-3">
        <MiniTable
          columns={[
            { label: "Level" },
            { label: "Peserta", sublabel: "% Peserta", align: "right" },
            { label: "RKAP", sublabel: "% Capaian", align: "right" },
          ]}
          rows={perLevel.map(({ level, value }) => {
            const rkap = sumBy(
              pesertaPerRegional,
              (row) => row.targetPeserta[levelKey(level)],
            );
            return {
              key: String(level),
              cells: [
                <LevelName key="level" level={level} />,
                <Stacked
                  key="peserta"
                  main={formatNumber(value)}
                  sub={formatPercent(percentOf(value, total))}
                />,
                <Stacked
                  key="rkap"
                  main={formatNumber(rkap)}
                  sub={<CapaianValue percent={capaian(value, rkap)} />}
                />,
              ],
            };
          })}
          legend={[
            {
              term: "RKAP / Peserta",
              description: "jumlah orang (RKAP peserta vs yang sudah terlatih)",
            },
            {
              term: "% Capaian",
              description:
                "peserta terlatih dibanding RKAP peserta level tsb (▲ = melebihi)",
            },
            { term: "% Peserta", description: "porsi dari total peserta" },
          ]}
        />
      </div>

      <div className="mt-3 space-y-1.5 rounded-lg border border-slate-200 p-3 text-[11px]">
        <div className="flex justify-between gap-2">
          <span className="text-slate-500">Dominasi Segmen</span>
          <span className="font-semibold text-slate-700">
            {dominan.map((item) => levelLabel(item.level)).join(" & ")} (
            {formatPercent(dominanShare)})
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500">Rasio Karpim : Karpel</span>
          <span className="font-semibold text-slate-700">
            1 :{" "}
            {karpim > 0 ? (karpel / karpim).toFixed(1).replace(".", ",") : "-"}{" "}
            Karyawan
          </span>
        </div>
      </div>
    </SummaryCard>
  );
}

function TrainingHourSummaryCard() {
  const {
    jamPerRegional,
    pesertaPerRegional,
    jamPerBidang,
    targetJamPerLevel,
    BULAN_BERJALAN,
  } = useDashboard();
  const target = sumBy(jamPerRegional, (row) => row.target);
  const realisasi = sumBy(jamPerRegional, (row) => row.realisasi);
  const peserta = sumBy(pesertaPerRegional, (row) => row.total);
  const bidangDominan = jamPerBidang.reduce((best, row) =>
    row.realisasi > best.realisasi ? row : best,
  );

  // RKAP (peserta × jam/orang) vs realisasi jam per level BOD
  const jamRows = LEVELS.map((level) => ({
    key: String(level),
    label: <LevelName key="level" level={level} />,
    rkapPeserta: sumBy(
      pesertaPerRegional,
      (row) => row.targetPeserta[levelKey(level)],
    ),
    rkapJam: targetJamPerLevel[level],
    peserta: sumBy(pesertaPerRegional, (row) => row[levelKey(level)]),
    jam: jamPerLevel(jamPerRegional, level),
  }));
  const jamTotal = {
    key: "total",
    label: "Total",
    rkapPeserta: sumBy(jamRows, (row) => row.rkapPeserta),
    rkapJam: target,
    peserta,
    jam: realisasi,
  };

  return (
    <SummaryCard eyebrow="Kapabilitas" title="Konsolidasi Jam Pembelajaran">
      <p className="text-[11px] text-slate-500">Volume Pelaksanaan Jam</p>
      <p className="text-2xl font-bold text-slate-800">
        <SlidingNumber value={realisasi} />
        <span className="text-xs font-normal text-slate-500">
          {" "}
          / {formatNumber(target)} Jam
        </span>
      </p>

      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full"
          style={{
            width: `${Math.min(percentOf(realisasi, target), 100)}%`,
            backgroundColor: JAM_COLOR,
          }}
        />
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-slate-500">
        <span>0 Jam</span>
        <span className="font-medium text-slate-600">
          {formatPercent(percentOf(realisasi, target))} RKAP tercapai
        </span>
        <span>{formatNumber(target)} Jam</span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-slate-200 p-3">
        <div>
          <p className="text-[11px] text-slate-500">Rata-rata Bulanan</p>
          <p className="text-sm font-bold text-slate-800">
            {formatDecimal(realisasi / BULAN_BERJALAN, 1)} Jam
          </p>
          <p className="text-[11px] text-slate-500">per bulan</p>
        </div>
        <div>
          <p className="text-[11px] text-slate-500">Rasio Jam / Peserta</p>
          <p className="text-sm font-bold text-slate-800">
            {peserta > 0 ? formatDecimal(realisasi / peserta, 2) : "-"} Jam
          </p>
          <p className="text-[11px] text-slate-500">per karyawan</p>
        </div>
      </div>

      <div className="mt-3">
        <MiniTable
          columns={[
            { label: "Level" },
            {
              key: "rkapPeserta",
              group: "RKAP",
              label: "Peserta",
              align: "right",
            },
            {
              key: "rkapJamOrang",
              group: "RKAP",
              label: "Jam/Orang",
              align: "right",
            },
            {
              key: "rkapJam",
              group: "RKAP",
              label: "Target Jam",
              align: "right",
            },
            {
              key: "realPeserta",
              group: "Realisasi",
              label: "Peserta",
              sublabel: "% RKAP",
              align: "right",
            },
            {
              key: "realJamOrang",
              group: "Realisasi",
              label: "Jam/Orang",
              align: "right",
            },
            {
              key: "realJam",
              group: "Realisasi",
              label: "Total Realisasi",
              sublabel: "% RKAP",
              align: "right",
            },
          ]}
          rows={[...jamRows, jamTotal].map((row) => ({
            key: row.key,
            emphasis: row.key === "total",
            cells: [
              row.label,
              formatNumber(row.rkapPeserta),
              formatDecimal(row.rkapJam / Math.max(row.rkapPeserta, 1), 1),
              formatNumber(row.rkapJam),
              <Stacked
                key="peserta"
                main={formatNumber(row.peserta)}
                sub={
                  <CapaianValue
                    percent={capaian(row.peserta, row.rkapPeserta)}
                  />
                }
              />,
              row.peserta > 0 ? formatDecimal(row.jam / row.peserta, 1) : "-",
              <Stacked
                key="jam"
                main={formatNumber(row.jam)}
                sub={<CapaianValue percent={capaian(row.jam, row.rkapJam)} />}
              />,
            ],
          }))}
          legend={[
            {
              term: "RKAP Peserta",
              description: "target jumlah orang yang ikut pelatihan",
            },
            {
              term: "RKAP Jam/Orang",
              description: "target jam pembelajaran per orang di level tsb",
            },
            {
              term: "Target Jam",
              description: "RKAP peserta × RKAP jam/orang",
            },
            {
              term: "Realisasi Jam/Orang",
              description: "total realisasi jam ÷ realisasi peserta",
            },
            {
              term: "% RKAP",
              description:
                "realisasi dibanding RKAP-nya (▲ = melebihi)",
            },
          ]}
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-[11px]">
        <span className="text-slate-500">Bidang pembelajaran dominan</span>
        <span className="text-right font-semibold text-slate-700">
          {bidangDominan.bidang} ({formatNumber(bidangDominan.realisasi)} jam ·{" "}
          {formatPercent(percentOf(bidangDominan.realisasi, realisasi))})
        </span>
      </div>
    </SummaryCard>
  );
}

export function ExecutiveSummary() {
  return (
    <div className="space-y-4">
      {/* Baris 1: ringkasan RKAP + tabel rinciannya yang lebih lebar */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <BudgetSummaryCard />
        <div className="grid lg:col-span-2">
          <BudgetBreakdownCard />
        </div>
      </div>

      {/* Baris 2: kepesertaan (4) & kapabilitas (6); tabel jam lebih lebar */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-10">
        <div className="grid lg:col-span-4">
          <ParticipantSummaryCard />
        </div>
        <div className="grid lg:col-span-6">
          <TrainingHourSummaryCard />
        </div>
      </div>
    </div>
  );
}
