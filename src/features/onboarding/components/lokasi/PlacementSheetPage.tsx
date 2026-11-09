"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, MapPin, Plus } from "lucide-react";
import { cn } from "cn";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { PageHeader } from "@/components/shared/PageHeader";
import { useUnsavedChangesGuard } from "@/components/shared/UnsavedChangesProvider";
import { TABLE_HEAD_CLASS } from "@/components/shared/data-table";
import { Alert, Button, ButtonLink, EmptyState, Input, SearchInput, Skeleton, TabBar, useToast } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { ApiError } from "@/lib/http-client";
import { getEntityOptions, getPlacementSheet, savePhasePlacements } from "../../data/onboardingDummyApi";
import { useBatchSelection } from "../../hooks/useBatchSelection";
import { ONBOARDING_CRUMBS, onboardingRoutes } from "../../routes";
import type { PlacementSheet, PlacementSheetRow, ScheduledPhase } from "../../types/onboarding";
import { PHASE_LABELS, PHASE_SHORT_LABELS, SCHEDULED_PHASES, allowsSecondLocation } from "../../utils/phase";
import { BatchSelect } from "../shared/BatchSelect";
import { RecruitmentBadge } from "../shared/RecruitmentBadge";
import { ScheduleRange } from "../shared/ScheduleRange";
import { LocationPicker } from "./LocationPicker";
import {
  addDays,
  draftKey,
  mapChangeErrors,
  sameDraft,
  savedDraft,
  toChange,
  validateDraft,
  type DraftKey,
  type RowDraft,
  type RowErrors,
} from "./placementDraft";

const HEAD_CELL = "whitespace-nowrap px-3 py-2.5 text-left text-xs font-medium";
// relative: label sr-only (position absolute) di dalam sel ikut terpotong area
// gulir tabel; tanpa ini label lolos keluar dan melebarkan halaman
const BODY_CELL = "relative px-3 py-3 align-top";

interface PlacementSheetPageProps {
  initialBatchId: number | null;
  initialPhase: ScheduledPhase | null;
}

/**
 * Isi lokasi CKP per tahap: satu tab per tahap, satu baris per CKP. Perubahan
 * dikumpulkan dulu (lintas tab) lalu disimpan sekali lewat bar di bawah.
 */
export function PlacementSheetPage({ initialBatchId, initialPhase }: PlacementSheetPageProps) {
  const router = useRouter();
  const toast = useToast();
  const { batches, batchId, selectBatch } = useBatchSelection(initialBatchId);
  const [phase, setPhase] = useState<ScheduledPhase>(initialPhase ?? "field_learning");
  const [search, setSearch] = useState("");
  const [emptyOnly, setEmptyOnly] = useState(false);

  const sheetQuery = useAsyncData(async () => (await getPlacementSheet(batchId as number)).data, {
    deps: [batchId],
    enabled: batchId !== null,
  });
  const entitiesQuery = useAsyncData(async () => (await getEntityOptions()).data);

  // hasil simpan dipakai langsung supaya tidak berkedip ke data lama sambil memuat ulang
  const [fresh, setFresh] = useState<PlacementSheet | null>(null);
  const sheet = fresh && fresh.batch.id === batchId ? fresh : sheetQuery.data;

  const [drafts, setDrafts] = useState<Partial<Record<DraftKey, RowDraft>>>({});
  const [errors, setErrors] = useState<Partial<Record<DraftKey, RowErrors>>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const dirtyKeys = Object.keys(drafts) as DraftKey[];
  const dirtyCount = new Set(dirtyKeys.map((k) => k.split(":")[0])).size;
  useUnsavedChangesGuard(dirtyKeys.length > 0 && !saving);

  const entities = useMemo(() => entitiesQuery.data ?? [], [entitiesQuery.data]);
  const entityOptions = useMemo(
    () => entities.map((e) => ({ value: String(e.id), label: `${e.name} · ${e.regional?.name ?? "-"}` })),
    [entities],
  );
  const entityName = (id: string) => entities.find((e) => String(e.id) === id)?.name ?? null;

  const rows = sheet?.rows ?? [];
  const schedule = sheet?.schedules.find((s) => s.phase === phase);
  const twoLocations = allowsSecondLocation(phase);

  function effective(row: PlacementSheetRow, p: ScheduledPhase): RowDraft {
    return drafts[draftKey(row.id, p)] ?? savedDraft(row, p);
  }

  /**
   * Tahap dianggap terisi kalau lokasi awalnya tercatat, termasuk "unit belum
   * cocok" (unit hasil impor yang tidak dikenali), sama dengan hitungan di
   * halaman Progres.
   */
  function isFilled(row: PlacementSheetRow, p: ScheduledPhase): boolean {
    const draft = drafts[draftKey(row.id, p)];
    return draft ? Boolean(draft.entityId) : row.placements[p].some((s) => s.sequence === 1);
  }

  /** Lokasi awal tersimpan tapi unitnya tidak dikenali master entitas. */
  function isUnmatched(row: PlacementSheetRow, p: ScheduledPhase): boolean {
    return row.placements[p].some((s) => s.sequence === 1 && s.entity_id === null);
  }

  function update(row: PlacementSheetRow, patch: Partial<RowDraft>) {
    const key = draftKey(row.id, phase);
    const next = { ...effective(row, phase), ...patch };
    // lokasi kedua tidak berarti tanpa lokasi awal; tanggal tidak berarti tanpa lokasi kedua
    if (!next.entityId) Object.assign(next, { movedEntityId: "", movedOperationalId: "", movedAt: "" });
    if (!next.movedEntityId) Object.assign(next, { movedOperationalId: "", movedAt: "" });

    setDrafts((prev) => {
      const copy = { ...prev };
      if (sameDraft(next, savedDraft(row, phase))) delete copy[key];
      else copy[key] = next;
      return copy;
    });
    // error baris ini dihitung ulang begitu diubah, supaya langsung hilang saat sudah benar
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: validateDraft(next, phase, schedule) }));
    setConfirmDiscard(false);
  }

  function changePhase(next: ScheduledPhase) {
    setPhase(next);
    router.replace(onboardingRoutes.lokasi(batchId, next), { scroll: false });
  }

  function discard() {
    setDrafts({});
    setErrors({});
    setSaveError(null);
    setConfirmDiscard(false);
  }

  async function save() {
    if (!sheet || batchId === null) return;
    const local: Partial<Record<DraftKey, RowErrors>> = {};
    for (const key of dirtyKeys) {
      const p = key.split(":")[1] as ScheduledPhase;
      const rowErrors = validateDraft(drafts[key]!, p, sheet.schedules.find((s) => s.phase === p));
      if (Object.keys(rowErrors).length > 0) local[key] = rowErrors;
    }
    setErrors(local);
    setSaveError(null);
    const invalid = Object.keys(local) as DraftKey[];
    if (invalid.length > 0) {
      // pindah ke tab pertama yang bermasalah supaya errornya terlihat
      const firstPhase = invalid[0].split(":")[1] as ScheduledPhase;
      if (firstPhase !== phase) changePhase(firstPhase);
      toast.error("Lokasi belum bisa disimpan", `${invalid.length} isian perlu diperbaiki, lihat baris bertanda merah.`);
      return;
    }

    setSaving(true);
    try {
      const res = await saveChanges(batchId, dirtyKeys);
      setFresh(res);
      setDrafts({});
      setErrors({});
      toast.success(`Lokasi ${dirtyCount} CKP berhasil disimpan`);
    } catch (caught) {
      if (caught instanceof ApiError && caught.errors) setErrors(mapChangeErrors(caught.errors, dirtyKeys));
      setSaveError(caught instanceof Error ? caught.message : "Lokasi gagal disimpan");
    } finally {
      setSaving(false);
    }
  }

  async function saveChanges(id: number, keys: DraftKey[]) {
    return (await savePhasePlacements(id, { changes: keys.map((k) => toChange(k, drafts[k]!)) })).data;
  }

  const counts = Object.fromEntries(
    SCHEDULED_PHASES.map((p) => [p, rows.filter((r) => isFilled(r, p)).length]),
  ) as Record<ScheduledPhase, number>;

  const q = search.trim().toLowerCase();
  const visible = rows.filter(
    (r) =>
      (!q || r.nama_lengkap.toLowerCase().includes(q) || r.nik_sap.includes(q)) &&
      (!emptyOnly || !r.placements[phase].some((s) => s.sequence === 1 && s.entity_id !== null)),
  );

  const loading = !sheet && !sheetQuery.error;

  return (
    <div className="space-y-4 pb-4">
      <Breadcrumb
        items={[
          ...ONBOARDING_CRUMBS,
          { label: "Progress Onboarding", href: onboardingRoutes.progress(batchId) },
          { label: "Isi lokasi" },
        ]}
      />

      <PageHeader
        title="Isi lokasi per tahap"
        description="Lokasi tiap CKP untuk satu tahap. Perubahan baru tersimpan setelah klik Simpan perubahan."
        action={
          <BatchSelect
            batches={batches}
            value={batchId}
            onChange={selectBatch}
            disabled={dirtyKeys.length > 0}
          />
        }
      />

      {sheetQuery.error && <Alert tone="error">Gagal memuat lokasi CKP: {sheetQuery.error}</Alert>}

      <TabBar
        tabs={SCHEDULED_PHASES.map((p) => ({
          value: p,
          label: sheet ? `${PHASE_SHORT_LABELS[p]} ${counts[p]}/${rows.length}` : PHASE_SHORT_LABELS[p],
        }))}
        value={phase}
        onChange={changePhase}
      />

      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-slate-900">{PHASE_LABELS[phase]}</h2>
        <p className="text-sm text-slate-500">
          Jadwal batch{" "}
          <span className="tabular-nums">
            <ScheduleRange start={schedule?.start_date ?? null} end={schedule?.end_date ?? null} />
          </span>
          {twoLocations && " · Isi “Dipindah ke” hanya kalau CKP pindah unit di tengah tahap, beserta tanggal pindahnya."}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:w-72">
          <SearchInput value={search} onValueChange={setSearch} placeholder="Cari nama atau NIK SAP..." aria-label="Cari CKP" />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={emptyOnly}
            onChange={(e) => setEmptyOnly(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500/30"
          />
          Belum diisi saja
        </label>
      </div>

      {loading ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white">
          <EmptyState
            icon={MapPin}
            title="Belum ada CKP di batch ini"
            description="Tambahkan CKP dulu, lalu lokasinya bisa diisi per tahap di sini."
            action={
              <ButtonLink href={onboardingRoutes.pesertaCreate(batchId)} icon={Plus}>
                Tambah CKP
              </ButtonLink>
            }
          />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className={cn("w-full text-sm", twoLocations ? "min-w-240" : "min-w-160")}>
            <thead className={TABLE_HEAD_CLASS}>
              <tr>
                <th className={cn(HEAD_CELL, "sticky left-0 z-10 w-56 bg-primary-900")}>CKP</th>
                <th className={HEAD_CELL}>{twoLocations ? "Lokasi awal" : "Lokasi"}</th>
                {twoLocations && <th className={HEAD_CELL}>Dipindah ke</th>}
                {twoLocations && <th className={cn(HEAD_CELL, "w-48")}>Tanggal pindah</th>}
                {phase === "realization" && <th className={HEAD_CELL}>Lokasi pengangkatan</th>}
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-sm text-slate-500">
                    {emptyOnly && !q
                      ? `Semua CKP sudah punya lokasi ${PHASE_LABELS[phase]}.`
                      : "Tidak ada CKP yang cocok dengan pencarian."}
                  </td>
                </tr>
              ) : (
                visible.map((row) => {
                  const key = draftKey(row.id, phase);
                  const value = effective(row, phase);
                  const changed = Boolean(drafts[key]);
                  const rowErrors = errors[key] ?? {};
                  const appointment = effective(row, "appointment").entityId;
                  const differs = phase === "realization" && appointment && value.entityId && appointment !== value.entityId;
                  return (
                    <tr
                      key={row.id}
                      className={cn("group border-b border-slate-100 last:border-0", changed && "bg-secondary-50/60")}
                    >
                      <td
                        className={cn(
                          BODY_CELL,
                          "sticky left-0 z-10",
                          changed ? "bg-secondary-50" : "bg-white",
                        )}
                      >
                        <Link
                          href={onboardingRoutes.pesertaDetail(row.id)}
                          className="font-medium text-slate-800 hover:text-primary-700"
                        >
                          {row.nama_lengkap}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <RecruitmentBadge source={row.recruitment_source} />
                          {changed && <span className="text-xs font-medium text-secondary-800">Belum disimpan</span>}
                        </div>
                      </td>
                      <td className={cn(BODY_CELL, "min-w-64")}>
                        <LocationPicker
                          id={`${key}-awal`}
                          label={`${twoLocations ? "Lokasi awal" : "Lokasi"} ${PHASE_LABELS[phase]}, ${row.nama_lengkap}`}
                          entityId={value.entityId}
                          operationalId={value.operationalId}
                          entities={entities}
                          options={entityOptions}
                          placeholder={
                            !drafts[key] && isUnmatched(row, phase) ? "Unit belum cocok, pilih unit" : "Pilih unit"
                          }
                          disabled={saving || entitiesQuery.loading}
                          onChange={(entityId, operationalId) => update(row, { entityId, operationalId })}
                          onOperationalChange={(operationalId) => update(row, { operationalId })}
                        />
                      </td>
                      {twoLocations && (
                        <td className={cn(BODY_CELL, "min-w-64")}>
                          <LocationPicker
                            id={`${key}-pindah`}
                            label={`Dipindah ke, ${PHASE_LABELS[phase]}, ${row.nama_lengkap}`}
                            entityId={value.movedEntityId}
                            operationalId={value.movedOperationalId}
                            entities={entities}
                            options={entityOptions}
                            placeholder={value.entityId ? "Tidak dipindah" : "Isi lokasi awal dulu"}
                            disabled={saving || !value.entityId}
                            invalid={Boolean(rowErrors.moved_entity_id)}
                            onChange={(movedEntityId, movedOperationalId) =>
                              update(row, { movedEntityId, movedOperationalId })
                            }
                            onOperationalChange={(movedOperationalId) => update(row, { movedOperationalId })}
                          />
                          {rowErrors.moved_entity_id && (
                            <p className="mt-1 text-xs text-rose-600">{rowErrors.moved_entity_id}</p>
                          )}
                        </td>
                      )}
                      {twoLocations && (
                        <td className={BODY_CELL}>
                          <label htmlFor={`${key}-tanggal`} className="sr-only">
                            Tanggal pindah {PHASE_LABELS[phase]}, {row.nama_lengkap}
                          </label>
                          <Input
                            id={`${key}-tanggal`}
                            type="date"
                            value={value.movedAt}
                            min={schedule?.start_date ? addDays(schedule.start_date, 1) : undefined}
                            max={schedule?.end_date ?? undefined}
                            disabled={saving || !value.movedEntityId}
                            invalid={Boolean(rowErrors.moved_at)}
                            onChange={(e) => update(row, { movedAt: e.target.value })}
                          />
                          {rowErrors.moved_at && <p className="mt-1 text-xs text-rose-600">{rowErrors.moved_at}</p>}
                        </td>
                      )}
                      {phase === "realization" && (
                        <td className={BODY_CELL}>
                          <p className="pt-2.5 text-slate-800">
                            {appointment ? entityName(appointment) : <span className="text-slate-500">Belum diisi</span>}
                          </p>
                          {differs && (
                            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-secondary-800">
                              <AlertTriangle aria-hidden className="h-3.5 w-3.5" />
                              Realisasi beda dari pengangkatan
                            </p>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {dirtyKeys.length > 0 && (
        <div
          role="region"
          aria-label="Perubahan belum disimpan"
          className="sticky bottom-4 z-20 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-lg shadow-slate-900/10 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="text-sm">
            <p className="font-medium text-slate-900">{dirtyCount} CKP diubah, belum disimpan</p>
            {saveError ? (
              <p className="text-rose-600">{saveError}</p>
            ) : (
              <p className="text-slate-500">Perubahan di tab lain ikut tersimpan.</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {confirmDiscard ? (
              <>
                <span className="text-sm text-slate-700">Buang semua perubahan?</span>
                <Button variant="ghost" onClick={() => setConfirmDiscard(false)} disabled={saving}>
                  Tidak
                </Button>
                <Button variant="danger" onClick={discard} disabled={saving}>
                  Ya, buang
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => setConfirmDiscard(true)} disabled={saving}>
                  Batalkan
                </Button>
                <Button onClick={save} loading={saving}>
                  Simpan perubahan
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
