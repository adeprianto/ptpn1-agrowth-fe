"use client";

import { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  Input,
  Skeleton,
  useToast,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatNumber } from "@/lib/format";
import type { RkapTargetLevel, RkapTargetSheet } from "@/types/api/rkap-budget";
import { getTargetRkap, simpanTargetRkap } from "../api/anggaranApi";

type Draft = Record<number, { peserta: string; jam: string }>;

const toText = (value: number | null) => (value === null ? "" : String(value));
const toNumber = (text: string) =>
  text.trim() === "" ? null : Number(text.replace(",", "."));

function draftFrom(levels: RkapTargetLevel[]): Draft {
  return Object.fromEntries(
    levels.map((level) => [
      level.level_bod,
      {
        peserta: toText(level.target_participants),
        jam: toText(level.target_hours_per_person),
      },
    ]),
  );
}

/**
 * Target peserta dan jam pembelajaran per level BOD untuk entity + tahun yang
 * sama dengan lembar anggaran. Target jam = peserta × jam/orang. Jadi
 * pembanding RKAP di dashboard (kepesertaan dan jam pembelajaran).
 */
export function TargetRkapCard({
  tahun,
  entityId,
}: {
  tahun: number;
  entityId: number;
}) {
  const toast = useToast();
  const [saved, setSaved] = useState<RkapTargetSheet | null>(null);
  const [draft, setDraft] = useState<{ key: string; values: Draft } | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const key = `${tahun}:${entityId}`;
  const {
    data,
    loading,
    error: loadError,
  } = useAsyncData((signal) => getTargetRkap({ tahun, entityId }, signal), {
    deps: [tahun, entityId],
  });
  const sheet =
    saved && `${saved.year}:${saved.entity.id}` === key ? saved : data;
  const values =
    draft?.key === key ? draft.values : sheet ? draftFrom(sheet.levels) : {};
  const original = sheet ? draftFrom(sheet.levels) : {};
  const dirty = JSON.stringify(values) !== JSON.stringify(original);
  const editable = sheet?.can_edit ?? false;

  function ubah(level: number, field: "peserta" | "jam", text: string) {
    // peserta bilangan bulat, jam/orang boleh desimal
    const clean =
      field === "peserta"
        ? text.replace(/\D/g, "")
        : text.replace(/[^\d.,]/g, "");
    setDraft({
      key,
      values: { ...values, [level]: { ...values[level], [field]: clean } },
    });
    setError(null);
  }

  async function simpan() {
    if (!sheet) return;
    setSaving(true);
    setError(null);
    try {
      const hasil = await simpanTargetRkap({
        year: sheet.year,
        entity_id: sheet.entity.id,
        levels: sheet.levels.map(({ level_bod }) => ({
          level_bod,
          target_participants: toNumber(values[level_bod].peserta),
          target_hours_per_person: toNumber(values[level_bod].jam),
        })),
      });
      setSaved(hasil);
      setDraft(null);
      toast.success(
        "Target RKAP berhasil disimpan",
        `${hasil.entity.name} · ${hasil.year}`,
      );
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const rows = (sheet?.levels ?? []).map((level) => {
    const peserta = toNumber(values[level.level_bod]?.peserta ?? "");
    const jam = toNumber(values[level.level_bod]?.jam ?? "");
    return {
      level,
      peserta,
      jam,
      total: peserta !== null && jam !== null ? peserta * jam : null,
    };
  });
  const sum = (pick: (row: (typeof rows)[number]) => number | null) =>
    rows.reduce((total, row) => total + (pick(row) ?? 0), 0);

  return (
    <Card padding="roomy">
      <CardHeader
        title={
          sheet
            ? `Target Peserta & Jam ${sheet.entity.name} · ${sheet.year}`
            : "Target Peserta & Jam"
        }
        description="Target jumlah peserta dan jam pembelajaran per orang di tiap level BOD. Target jam dihitung otomatis: peserta × jam per orang."
        action={
          dirty ? (
            <Badge tone="amber">Belum disimpan</Badge>
          ) : sheet && !editable ? (
            <Badge tone="slate">Mode baca saja</Badge>
          ) : undefined
        }
      />

      {loadError && (
        <div className="mt-4">
          <Alert tone="error">Gagal memuat target: {loadError}</Alert>
        </div>
      )}

      <div className="mt-4 overflow-x-auto">
        {!sheet && loading ? (
          <Skeleton className="h-72 rounded-2xl" />
        ) : (
          sheet && (
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                  <th className="py-2 pr-3 font-medium">Level</th>
                  <th className="py-2 pr-3 text-right font-medium">
                    Target Peserta
                  </th>
                  <th className="py-2 pr-3 text-right font-medium">
                    Jam / Orang
                  </th>
                  <th className="py-2 text-right font-medium">Target Jam</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ level, total }) => (
                  <tr
                    key={level.level_bod}
                    className="border-b border-slate-100"
                  >
                    <td className="py-2 pr-3 font-medium text-slate-800">
                      {level.label}
                    </td>
                    {(["peserta", "jam"] as const).map((field) => (
                      <td key={field} className="py-2 pr-3">
                        <div className="flex justify-end">
                          {editable ? (
                            <Input
                              inputMode={
                                field === "peserta" ? "numeric" : "decimal"
                              }
                              aria-label={`${field === "peserta" ? "Target peserta" : "Jam per orang"} ${level.label}`}
                              value={values[level.level_bod]?.[field] ?? ""}
                              disabled={saving}
                              onChange={(event) =>
                                ubah(level.level_bod, field, event.target.value)
                              }
                              className="max-w-36 text-right tabular-nums"
                            />
                          ) : (
                            <p className="text-right tabular-nums">
                              {values[level.level_bod]?.[field] || "-"}
                            </p>
                          )}
                        </div>
                      </td>
                    ))}
                    <td className="py-2 text-right tabular-nums text-slate-700">
                      {total === null ? "-" : formatNumber(total)}
                    </td>
                  </tr>
                ))}
                <tr className="font-semibold text-slate-900">
                  <td className="py-2 pr-3">Total</td>
                  <td className="py-2 pr-3 text-right tabular-nums">
                    {formatNumber(sum((row) => row.peserta))}
                  </td>
                  <td className="py-2 pr-3" />
                  <td className="py-2 text-right tabular-nums">
                    {formatNumber(sum((row) => row.total))}
                  </td>
                </tr>
              </tbody>
            </table>
          )
        )}
      </div>

      {editable && dirty && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
          {error && <p className="text-sm text-rose-600 sm:mr-auto">{error}</p>}
          <Button
            variant="outline"
            onClick={() => setDraft(null)}
            disabled={saving}
          >
            Batalkan
          </Button>
          <Button onClick={simpan} loading={saving}>
            Simpan target
          </Button>
        </div>
      )}
    </Card>
  );
}
