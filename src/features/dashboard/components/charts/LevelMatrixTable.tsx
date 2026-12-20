"use client";

import { useState } from "react";
import { SlidingNumber } from "@/components/ui";
import { ConsolidationPanel } from "./ConsolidationPanel";
import { HeatMatrixTable, matrixSelectClass } from "./HeatMatrixTable";
import { formatNumber } from "@/lib/format";
import { formatPercent } from "./format";
import {
  LEVELS,
  LEVEL_COLORS,
  PESERTA_SERIES,
  labelScope,
  levelKey,
  levelLabel,
  type Entity,
  type EntityScope,
  type LevelKey,
} from "./dashboardConstants";
import { useDashboard } from "../DashboardDataContext";
import { capaian, isOverTarget } from "./overTarget";

type MatrixRow = { regional: Entity } & Record<LevelKey, number>;

interface LevelMatrixTableProps<T extends MatrixRow> {
  data: T[];
  /** RKAP per level BOD untuk satu entity */
  targetOf: (row: T, key: LevelKey) => number;
  /** Apa yang dihitung, mis. "peserta" atau "jam pembelajaran" — dipakai di keterangan */
  measure: string;
  /** Satuan nilai, mis. "orang" atau "jam" */
  unit: string;
  /** Warna dasar (rgb "r, g, b") untuk arsiran sel, makin besar makin pekat */
  heatRgb?: string;
  /** Warna aksen panel konsolidasi (hex) */
  accent: string;
  /** Judul panel konsolidasi, mis. "Konsolidasi Peserta" */
  title: string;
  /** Tampilkan dropdown entitas (default Seluruh PTPN 1) */
  entityFilter?: boolean;
}

const ROWS = LEVELS.map((level) => ({
  key: levelKey(level),
  label: levelLabel(level),
}));

// Satu entity dipilih: satu kolom saja kurang informatif, jadi tampilkan
// RKAP & realisasinya berdampingan
const SINGLE_COLUMNS = [
  { key: "target", label: "RKAP" },
  { key: "realisasi", label: "Realisasi" },
];

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

/**
 * Matriks baris = level BOD-1..6, kolom = HO & regional, dengan panel
 * konsolidasi per level di sampingnya.
 */
export function LevelMatrixTable<T extends MatrixRow>({
  data,
  targetOf,
  measure,
  unit,
  heatRgb,
  accent,
  title,
  entityFilter = false,
}: LevelMatrixTableProps<T>) {
  const { ENTITY_SCOPE_OPTIONS } = useDashboard();
  const [scope, setScope] = useState<EntityScope>("ALL");
  const entityColumns = data.map(({ regional }) => ({
    key: regional,
    label: regional === "HO" ? "HO" : `REG ${regional}`,
  }));
  const byEntity = new Map(data.map((row) => [row.regional, row]));
  const scopeRows =
    scope === "ALL" ? data : data.filter((row) => row.regional === scope);

  const perLevel = LEVELS.map((level) => {
    const key = levelKey(level);
    return {
      level,
      realisasi: scopeRows.reduce((sum, row) => sum + row[key], 0),
      target: scopeRows.reduce((sum, row) => sum + targetOf(row, key), 0),
    };
  });
  const realisasi = perLevel.reduce((sum, row) => sum + row.realisasi, 0);
  const target = perLevel.reduce((sum, row) => sum + row.target, 0);
  const persen = capaian(realisasi, target);
  const unitLabel = capitalize(unit);

  const valueOf = (rowKey: string, columnKey: string) => {
    if (scope === "ALL") {
      return byEntity.get(columnKey as Entity)?.[rowKey as LevelKey] ?? 0;
    }
    const row = byEntity.get(scope);
    if (!row) return 0;
    return columnKey === "target"
      ? targetOf(row, rowKey as LevelKey)
      : row[rowKey as LevelKey];
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="min-w-0 lg:col-span-2">
        <HeatMatrixTable
          rowHeader="Level"
          rows={ROWS}
          columns={scope === "ALL" ? entityColumns : SINGLE_COLUMNS}
          valueOf={valueOf}
          measure={measure}
          unit={unit}
          rowNoun="level BOD"
          columnNoun={scope === "ALL" ? "HO/regional" : "kolom"}
          heatRgb={heatRgb}
          controls={
            entityFilter && (
              <label className="flex items-center gap-2 text-xs text-slate-500">
                Entitas
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value as EntityScope)}
                  className={matrixSelectClass}
                >
                  {ENTITY_SCOPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            )
          }
        />
      </div>

      <ConsolidationPanel
        accent={accent}
        title={title}
        caption={labelScope(scope)}
        headline={<SlidingNumber value={realisasi} />}
        headlineUnit={`/ ${formatNumber(target)} ${unitLabel}`}
        progress={{
          percent: persen,
          label: `${formatPercent(persen)} RKAP tercapai`,
          over: isOverTarget(realisasi, target),
        }}
        rows={perLevel.map((row) => ({
          name: levelLabel(row.level),
          color: LEVEL_COLORS[row.level],
          value: formatNumber(row.realisasi),
          note: `RKAP ${formatNumber(row.target)} · ${formatPercent(
            capaian(row.realisasi, row.target),
          )} tercapai`,
          bar: capaian(row.realisasi, row.target),
          over: isOverTarget(row.realisasi, row.target),
        }))}
      />
    </div>
  );
}

/** Matriks peserta per level × entity, dengan dropdown entitas */
export function ParticipantLevelMatrix() {
  const { pesertaPerRegional } = useDashboard();
  return (
    <LevelMatrixTable
      data={pesertaPerRegional}
      targetOf={(row, key) => row.targetPeserta[key]}
      measure="peserta"
      unit="orang"
      accent={PESERTA_SERIES.karpel.color}
      title="Konsolidasi Peserta"
      entityFilter
    />
  );
}

/** Matriks realisasi jam per level × entity */
export function TrainingHourLevelMatrix() {
  const { jamPerRegional } = useDashboard();
  return (
    <LevelMatrixTable
      data={jamPerRegional}
      targetOf={(row, key) => row.targetJam[key]}
      measure="jam pembelajaran"
      unit="jam"
      heatRgb="59, 130, 246"
      accent="#8b6300"
      title="Konsolidasi Jam Pembelajaran"
    />
  );
}
