"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
  type LabelProps,
} from "recharts";
import { SlidingNumber } from "@/components/ui";
import { ConsolidationPanel } from "./ConsolidationPanel";
import { ParticipantLevelModal } from "./ParticipantLevelModal";
import { SerapanBadge, capaianTone } from "./overTarget";
import { DIMMED_OPACITY, highlightTick } from "./overTargetBarShape";
import { formatNumber } from "@/lib/format";
import { formatPercent, percentOf } from "./format";
import {
  KARPEL_LEVELS,
  KARPIM_LEVELS,
  LEVELS,
  LEVEL_COLORS,
  formatEntityName as entityName,
  formatEntityShort as formatRegionalLabel,
  levelKey,
  levelLabel,
  type Entity,
  type Level,
  type LevelKey,
  type PesertaDatum as ParticipantDatum,
} from "./dashboardConstants";
import { useDashboard } from "../DashboardDataContext";

interface TooltipPayloadItem {
  dataKey?: string | number;
  name?: string;
  value?: number | string;
  color?: string;
  payload?: ParticipantDatum;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string | number;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const datum = payload[0]?.payload;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-lg">
      <p className="mb-2 text-sm font-semibold text-slate-800">
        {entityName(String(label))}
      </p>
      <div className="space-y-1.5">
        {/* Recharts mengirim payload urut bawah→atas; dibalik supaya
            urutannya sama dengan tumpukan yang terlihat (atas→bawah) */}
        {[...payload].reverse().map((item) => (
          <div
            key={String(item.dataKey)}
            className="flex items-center justify-between gap-6 text-xs"
          >
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-slate-500">{item.name}</span>
            </div>
            <span className="font-medium text-slate-800">
              {formatNumber(Number(item.value))}
            </span>
          </div>
        ))}
      </div>
      {datum && (
        <div className="mt-2 flex items-center justify-between gap-6 border-t border-slate-100 pt-2 text-xs font-semibold">
          <span className="text-slate-600">Total</span>
          <span className="text-slate-800">{formatNumber(datum.total)}</span>
        </div>
      )}
    </div>
  );
}

const ACCENT = "#334155";

/** Warna teks label di dalam segmen: putih di segmen gelap, gelap di segmen terang. */
const LEVEL_LABEL_TEXT: Record<Level, string> = {
  1: "#ffffff",
  2: "#ffffff",
  3: "#1e293b",
  4: "#1e293b",
  5: "#1e293b",
  6: "#ffffff",
};

/** Label hanya ditulis kalau segmennya cukup besar untuk memuat angkanya. */
const MIN_LABEL_HEIGHT = 16;
const MIN_LABEL_WIDTH = 24;

function ParticipantLevelSummary() {
  const { pesertaPerRegional: data } = useDashboard();
  const perLevel = LEVELS.map((level) => ({
    level,
    value: data.reduce((sum, row) => sum + row[levelKey(level)], 0),
  }));
  const grandTotal = perLevel.reduce((sum, item) => sum + item.value, 0);
  const share = (value: number) =>
    grandTotal > 0 ? (value / grandTotal) * 100 : 0;

  // Dua level dengan peserta terbanyak, ditampilkan urut level
  const dominan = [...perLevel]
    .sort((x, y) => y.value - x.value)
    .slice(0, 2)
    .sort((x, y) => x.level - y.level);
  const dominanShare = share(
    dominan.reduce((sum, item) => sum + item.value, 0),
  );

  return (
    <ConsolidationPanel
      accent={ACCENT}
      title="Total Konsolidasi per Level"
      caption={`Seluruh ${data.length} entitas (HO & regional)`}
      headline={<SlidingNumber value={grandTotal} />}
      headlineUnit="Orang"
      rows={perLevel.map(({ level, value }) => ({
        name: levelLabel(level),
        color: LEVEL_COLORS[level],
        value: formatNumber(value),
        note: `${formatPercent(share(value))} dari total · ${KARPIM_LEVELS.includes(level) ? "Karpim" : "Karpel"}`,
        bar: share(value),
      }))}
      footer={
        <p className="rounded-lg bg-white px-3 py-2 text-[11px] text-slate-500">
          Dominasi segmen:{" "}
          <span className="font-semibold text-slate-800">
            {dominan.map((item) => levelLabel(item.level)).join(" & ")} (
            {formatPercent(dominanShare)})
          </span>
        </p>
      }
    />
  );
}

/**
 * Rincian satu entity per level BOD: terlatih vs target peserta, serta
 * porsinya terhadap seluruh karyawan entity & seluruh karyawan level itu.
 */
type DetailDatum = Omit<ParticipantDatum, "regional">;

// Gabungan seluruh entity, dipakai sebagai rincian bawaan (Seluruh PTPN)
const sumLevelValues = (
  data: ParticipantDatum[],
  pick: (row: ParticipantDatum) => Record<LevelKey, number>,
) =>
  Object.fromEntries(
    LEVELS.map((level) => [
      levelKey(level),
      data.reduce((sum, row) => sum + pick(row)[levelKey(level)], 0),
    ]),
  ) as Record<LevelKey, number>;

const ptpnDatumOf = (data: ParticipantDatum[]): DetailDatum => ({
  ...sumLevelValues(data, (row) => row),
  total: data.reduce((sum, row) => sum + row.total, 0),
  karpim: data.reduce((sum, row) => sum + row.karpim, 0),
  karpel: data.reduce((sum, row) => sum + row.karpel, 0),
  karyawan: sumLevelValues(data, (row) => row.karyawan),
  targetPeserta: sumLevelValues(data, (row) => row.targetPeserta),
});

interface EntityLevelDetailProps {
  datum: DetailDatum;
  /** Nama di kalimat keterangan, mis. "Regional 1" atau "PTPN" */
  nama: string;
  /** Judul panel, mis. "Regional 1" atau "Seluruh PTPN (7 entity)" */
  judul: string;
  /** Kalau diisi, tampil tombol kembali ke rincian seluruh PTPN */
  onReset?: () => void;
  /** id entity untuk daftar peserta; kosong = seluruh PTPN */
  entityId?: number;
}

function EntityLevelDetail({
  datum,
  nama,
  judul,
  onReset,
  entityId,
}: EntityLevelDetailProps) {
  const { TAHUN_ANGGARAN } = useDashboard();
  const [modalLevel, setModalLevel] = useState<Level>(1);
  const [modalOpen, setModalOpen] = useState(false);
  const sumOf = (values: Record<LevelKey, number>) =>
    LEVELS.reduce((sum, level) => sum + values[levelKey(level)], 0);
  const range = (levels: readonly (typeof LEVELS)[number][]) =>
    `${levelLabel(levels[0])}–${levelLabel(levels[levels.length - 1])}`;

  const totalKaryawan = sumOf(datum.karyawan);
  const totalTarget = sumOf(datum.targetPeserta);
  const capaianTotal = percentOf(datum.total, totalTarget);

  return (
    <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-slate-800">
            Rincian Peserta: {judul}
          </h4>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {onReset ? (
              <>
                Klik bar lain untuk ganti entitas, atau{" "}
                <button
                  type="button"
                  onClick={onReset}
                  className="font-medium text-primary-700 hover:underline"
                >
                  tampilkan seluruh PTPN
                </button>
              </>
            ) : (
              "Klik bar entitas untuk melihat rincian per HO/regional"
            )}{" "}
            Klik kartu level untuk melihat daftar pesertanya.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
            Karyawan {nama}: <b>{formatNumber(totalKaryawan)}</b> orang
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
            Terlatih <b>{formatNumber(datum.total)}</b> dari RKAP{" "}
            <b>{formatNumber(totalTarget)}</b>
            <SerapanBadge
              percent={capaianTotal}
              overTitle="Melebihi RKAP peserta"
            />
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
            Karpim ({range(KARPIM_LEVELS)}): <b>{formatNumber(datum.karpim)}</b>
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
            Karpel ({range(KARPEL_LEVELS)}): <b>{formatNumber(datum.karpel)}</b>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {LEVELS.map((level) => {
          const key = levelKey(level);
          const terlatih = datum[key];
          const target = datum.targetPeserta[key];
          const karyawanLevel = datum.karyawan[key];
          const capaian = percentOf(terlatih, target);
          const tone = capaianTone(capaian);
          return (
            <button
              type="button"
              key={level}
              onClick={() => {
                setModalLevel(level);
                setModalOpen(true);
              }}
              aria-label={`Lihat daftar peserta ${levelLabel(level)}`}
              className="rounded-lg border border-slate-200 p-3 text-left transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
              style={{ borderTopColor: LEVEL_COLORS[level], borderTopWidth: 3 }}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-slate-500">
                  {levelLabel(level)}
                </p>
                <SerapanBadge
                  percent={capaian}
                  overTitle="Melebihi RKAP peserta"
                />
              </div>

              <p className="mt-1 text-lg font-bold text-slate-900">
                {formatNumber(terlatih)}
                <span className="ml-1 text-[11px] font-normal text-slate-500">
                  / {formatNumber(target)} orang RKAP
                </span>
              </p>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(capaian, 100)}%`,
                    backgroundColor: tone.bar,
                  }}
                />
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Capaian RKAP peserta {levelLabel(level)}
              </p>

              <dl className="mt-2 space-y-1.5 border-t border-slate-100 pt-2 text-[11px] leading-snug text-slate-500">
                <div>
                  <dt className="inline font-bold text-slate-800">
                    {formatPercent(percentOf(terlatih, totalKaryawan))}
                  </dt>{" "}
                  <dd className="inline">
                    karyawan {levelLabel(level)} yang terlatih dari seluruh
                    karyawan {nama} ({formatNumber(totalKaryawan)} orang)
                  </dd>
                </div>
                <div>
                  <dt className="inline font-bold text-slate-800">
                    {formatPercent(percentOf(terlatih, karyawanLevel))}
                  </dt>{" "}
                  <dd className="inline">
                    karyawan {levelLabel(level)} yang terlatih dari seluruh
                    karyawan {levelLabel(level)} di {nama} (
                    {formatNumber(karyawanLevel)} orang)
                  </dd>
                </div>
              </dl>
            </button>
          );
        })}
      </div>

      <ParticipantLevelModal
        key={modalLevel}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        tahun={TAHUN_ANGGARAN}
        level={modalLevel}
        entityId={entityId}
        cakupan={entityId === undefined ? "Seluruh PTPN" : nama}
        terlatih={datum[levelKey(modalLevel)]}
        target={datum.targetPeserta[levelKey(modalLevel)]}
      />
    </div>
  );
}

export function RegionalParticipantsChart() {
  const { pesertaPerRegional: data, entityIdOf } = useDashboard();
  // null = seluruh PTPN (bawaan); klik bar untuk memilih satu entity
  const [selected, setSelected] = useState<Entity | null>(null);
  const selectedDatum = data.find((row) => row.regional === selected);

  // Saat ada entity dipilih, bar entity lain (beserta labelnya) dipudarkan
  const isDimmed = (regional?: string) =>
    selected !== null && regional !== selected;

  /** Jumlah peserta level itu di tengah segmen, mis. "150"; disembunyikan kalau segmen terlalu kecil. */
  const renderSegmentLabel = (level: Level, props: LabelProps) => {
    const x = Number(props.x);
    const y = Number(props.y);
    const width = Number(props.width);
    const height = Number(props.height);
    if (height < MIN_LABEL_HEIGHT || width < MIN_LABEL_WIDTH) return null;

    const regional = data[Number(props.index)]?.regional;
    return (
      <text
        x={x + width / 2}
        y={y + height / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={10}
        fontWeight={600}
        fill={LEVEL_LABEL_TEXT[level]}
        opacity={isDimmed(regional) ? DIMMED_OPACITY : 1}
        pointerEvents="none"
      >
        {formatNumber(Number(props.value))}
      </text>
    );
  };

  const renderSegment = (props: BarShapeProps) => (
    <Rectangle
      {...props}
      fillOpacity={isDimmed(props.payload?.regional) ? DIMMED_OPACITY : 1}
    />
  );

  return (
    <div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* min-h: di layar lebar chart memanjang mengikuti tinggi panel di kanannya */}
        <div className="min-h-80 w-full lg:col-span-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              barCategoryGap="25%"
              margin={{ top: 20, right: 10, left: -10, bottom: 0 }}
              style={{ cursor: "pointer" }}
              onClick={(state) => {
                if (state && typeof state.activeLabel === "string") {
                  const label = state.activeLabel as Entity;
                  // Klik bar yang sama lagi = kembali ke seluruh PTPN
                  setSelected((prev) => (prev === label ? null : label));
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
                tick={highlightTick(selected, formatRegionalLabel)}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                tickFormatter={formatNumber}
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: "#f8fafc" }}
              />

              {/* stackId sama = ditumpuk. Bar pertama ada di paling bawah. */}
              {LEVELS.map((level, index) => (
                <Bar
                  key={level}
                  dataKey={levelKey(level)}
                  name={levelLabel(level)}
                  stackId="peserta"
                  fill={LEVEL_COLORS[level]}
                  shape={renderSegment}
                >
                  <LabelList
                    dataKey={levelKey(level)}
                    content={(props) => renderSegmentLabel(level, props)}
                  />
                  {/* Total per entity ditaruh di atas segmen paling atas */}
                  {index === LEVELS.length - 1 && (
                    <LabelList
                      dataKey="total"
                      position="top"
                      fontSize={11}
                      fill="#334155"
                      formatter={(value) => formatNumber(Number(value))}
                    />
                  )}
                </Bar>
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div>
          <ParticipantLevelSummary />
        </div>
      </div>

      {selectedDatum ? (
        <EntityLevelDetail
          datum={selectedDatum}
          nama={entityName(selectedDatum.regional)}
          judul={entityName(selectedDatum.regional)}
          onReset={() => setSelected(null)}
          entityId={entityIdOf(selectedDatum.regional)}
        />
      ) : (
        <EntityLevelDetail
          datum={ptpnDatumOf(data)}
          nama="PTPN"
          judul={`Seluruh PTPN (${data.length} entitas)`}
        />
      )}
    </div>
  );
}
