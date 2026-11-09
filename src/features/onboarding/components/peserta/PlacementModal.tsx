"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button, Field, Input, Modal, ModalActions, SearchableSelect, Select, useToast } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { ApiError } from "@/lib/http-client";
import { isEqualDeep } from "@/lib/is-equal-deep";
import {
  getEntityOptions,
  saveParticipantPlacements,
  type EntityOptionItem,
} from "../../data/onboardingDummyApi";
import type {
  ParticipantDetail,
  ParticipantProgressPhase,
  PlacementInput,
  PlacementSequence,
  ScheduledPhase,
} from "../../types/onboarding";
import { allowsSecondLocation, formatDateRange } from "../../utils/phase";
import { addDays } from "../lokasi/placementDraft";

/** Satu isian lokasi: entity + entity operational (komoditas) + tanggal pindah (khusus lokasi kedua). */
interface Slot {
  entityId: string;
  operationalId: string;
  movedAt: string;
}

type SlotKey = `${ScheduledPhase}:${PlacementSequence}`;

const EMPTY: Slot = { entityId: "", operationalId: "", movedAt: "" };

/** Isian awal dari detail CKP; operational dicocokkan lewat nama komoditas. */
function initialSlots(detail: ParticipantDetail, entities: EntityOptionItem[]) {
  const slots: Partial<Record<SlotKey, Slot>> = {};
  for (const phase of detail.progress) {
    for (const loc of phase.locations) {
      if (!loc.entity) continue;
      const entity = entities.find((e) => e.id === loc.entity?.id);
      const op = entity?.operationals.find((o) => o.commodity === loc.commodity) ?? entity?.operationals[0];
      slots[`${phase.phase}:${loc.sequence}`] = {
        entityId: String(loc.entity.id),
        operationalId: op ? String(op.id) : "",
        movedAt: loc.moved_at ?? "",
      };
    }
  }
  return slots;
}

interface PlacementModalProps {
  open: boolean;
  onClose: () => void;
  detail: ParticipantDetail;
  /** Dipanggil dengan detail CKP terbaru dari respons simpan */
  onSaved: (detail: ParticipantDetail) => void;
}

/**
 * Isi/ubah lokasi seluruh tahap satu CKP sekaligus (PUT placements, replace).
 * FL, PA, dan OJT punya isian kedua "Dipindah ke" kalau CKP dipindah di tengah tahap.
 */
export function PlacementModal({ open, onClose, detail, onSaved }: PlacementModalProps) {
  const toast = useToast();
  const entities = useAsyncData(async () => (await getEntityOptions()).data);
  const [slots, setSlots] = useState<Partial<Record<SlotKey, Slot>> | null>(null);
  const [initial, setInitial] = useState<Partial<Record<SlotKey, Slot>> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);

  // isian diisi sekali begitu daftar entity tersedia
  const entityList = entities.data ?? [];
  if (slots === null && entities.data) {
    const start = initialSlots(detail, entities.data);
    setSlots(start);
    setInitial(start);
  }
  const current = slots ?? {};
  const dirty = slots !== null && !isEqualDeep(slots, initial);

  /** Esc, klik latar, dan Batal minta konfirmasi dulu kalau ada perubahan. */
  function requestClose() {
    if (dirty && !saving) setConfirmClose(true);
    else onClose();
  }

  const entityOptions = entityList.map((e) => ({
    value: String(e.id),
    label: `${e.name} · ${e.regional?.name ?? "-"}`,
  }));

  function setSlot(key: SlotKey, entityId: string) {
    const entity = entityList.find((e) => String(e.id) === entityId);
    setSlots((prev) => ({
      ...prev,
      [key]: {
        entityId,
        operationalId: entity?.operationals[0] ? String(entity.operationals[0].id) : "",
        movedAt: prev?.[key]?.movedAt ?? "",
      },
    }));
  }

  function setOperational(key: SlotKey, operationalId: string) {
    setSlots((prev) => ({ ...prev, [key]: { ...(prev?.[key] ?? EMPTY), operationalId } }));
  }

  function setMovedAt(key: SlotKey, movedAt: string) {
    setSlots((prev) => ({ ...prev, [key]: { ...(prev?.[key] ?? EMPTY), movedAt } }));
  }

  function clearSlot(key: SlotKey) {
    setSlots((prev) => {
      const next = { ...prev };
      delete next[key];
      // lokasi kedua tidak boleh ada tanpa lokasi awal
      if (key.endsWith(":1")) delete next[key.replace(":1", ":2") as SlotKey];
      return next;
    });
  }

  async function save() {
    const missingDate = detail.progress.find(
      (ph) => current[`${ph.phase}:2`]?.entityId && !current[`${ph.phase}:2`]?.movedAt,
    );
    if (missingDate) {
      setError(`Tanggal pindah ${missingDate.label} wajib diisi.`);
      return;
    }

    const placements: PlacementInput[] = Object.entries(current)
      .filter(([, slot]) => slot?.entityId)
      .map(([key, slot]) => {
        const [phase, sequence] = key.split(":");
        return {
          phase: phase as ScheduledPhase,
          sequence: Number(sequence) as PlacementSequence,
          entity_id: Number(slot!.entityId),
          entity_operational_id: slot!.operationalId ? Number(slot!.operationalId) : null,
          moved_at: sequence === "2" ? slot!.movedAt || null : null,
        };
      });

    setSaving(true);
    setError(null);
    try {
      const res = await saveParticipantPlacements(detail.id, { placements });
      toast.success("Lokasi tahap berhasil disimpan");
      onSaved(res.data);
      onClose();
    } catch (caught) {
      const first = caught instanceof ApiError && caught.errors ? Object.values(caught.errors)[0]?.[0] : null;
      setError(first ?? (caught as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function renderMovedAt(key: SlotKey, phase: ParticipantProgressPhase) {
    const slot = current[key];
    const { start_date, end_date } = phase.schedule;
    return (
      <Field label="Tanggal pindah" required htmlFor={`${key}-tanggal`}>
        <Input
          id={`${key}-tanggal`}
          type="date"
          value={slot?.movedAt ?? ""}
          min={start_date ? addDays(start_date, 1) : undefined}
          max={end_date ?? undefined}
          disabled={!slot?.entityId}
          onChange={(e) => setMovedAt(key, e.target.value)}
        />
      </Field>
    );
  }

  function renderSlot(key: SlotKey, label: string, disabled = false) {
    const slot = current[key];
    const entity = entityList.find((e) => String(e.id) === slot?.entityId);
    return (
      <div className="space-y-2">
        <Field label={label}>
          <div className="flex gap-2">
            <div className="min-w-0 flex-1">
              <SearchableSelect
                value={slot?.entityId ?? ""}
                onChange={(value) => (value ? setSlot(key, value) : clearSlot(key))}
                options={entityOptions}
                placeholder={disabled ? "Isi lokasi awal dulu" : "Pilih unit"}
                searchPlaceholder="Cari nama unit..."
                disabled={disabled || entities.loading}
              />
            </div>
            {slot?.entityId && (
              <Button
                variant="ghost"
                icon={X}
                className="px-3"
                onClick={() => clearSlot(key)}
                aria-label={`Kosongkan ${label}`}
                title="Kosongkan"
              />
            )}
          </div>
        </Field>
        {entity && entity.operationals.length > 1 && (
          <Select
            aria-label={`Komoditas ${label}`}
            value={slot?.operationalId ?? ""}
            onChange={(e) => setOperational(key, e.target.value)}
            options={entity.operationals.map((o) => ({ value: String(o.id), label: o.commodity }))}
          />
        )}
      </div>
    );
  }

  return (
    <Modal
      open={open}
      onClose={requestClose}
      size="lg"
      title="Ubah lokasi tahap"
      description={`${detail.nama_lengkap} · tahap yang dikosongkan dianggap belum terisi`}
      footer={
        confirmClose ? (
          <ModalActions>
            <span className="mr-auto text-sm text-slate-700">Perubahan lokasi belum disimpan.</span>
            <Button variant="secondary" onClick={() => setConfirmClose(false)}>
              Lanjut edit
            </Button>
            <Button variant="danger" onClick={onClose}>
              Buang perubahan
            </Button>
          </ModalActions>
        ) : (
          <ModalActions>
            <Button variant="secondary" onClick={requestClose}>
              Batal
            </Button>
            <Button onClick={save} loading={saving} disabled={!slots}>
              Simpan lokasi
            </Button>
          </ModalActions>
        )
      }
    >
      <div className="space-y-5">
        {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        {detail.progress.map((phase) => (
          <fieldset key={phase.phase} className="space-y-3 rounded-xl bg-slate-50 p-4">
            <legend className="sr-only">{phase.label}</legend>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-semibold text-slate-900">{phase.label}</p>
              <p className="text-xs tabular-nums text-slate-500">
                {formatDateRange(phase.schedule.start_date, phase.schedule.end_date)}
              </p>
            </div>
            {allowsSecondLocation(phase.phase) ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {renderSlot(`${phase.phase}:1`, "Lokasi awal")}
                <div className="space-y-3">
                  {renderSlot(`${phase.phase}:2`, "Dipindah ke (opsional)", !current[`${phase.phase}:1`]?.entityId)}
                  {current[`${phase.phase}:2`]?.entityId && renderMovedAt(`${phase.phase}:2`, phase)}
                </div>
              </div>
            ) : (
              renderSlot(`${phase.phase}:1`, "Lokasi")
            )}
          </fieldset>
        ))}
      </div>
    </Modal>
  );
}
