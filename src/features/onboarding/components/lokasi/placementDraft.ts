import type {
  BatchPhaseSchedule,
  PhasePlacementChange,
  PlacementSheetRow,
  ScheduledPhase,
  ValidationErrors,
} from "../../types/onboarding";
import { allowsSecondLocation, formatDate } from "../../utils/phase";

/** Isian lokasi satu CKP di satu tahap; semua string supaya cocok dengan kontrol form. */
export interface RowDraft {
  entityId: string;
  operationalId: string;
  movedEntityId: string;
  movedOperationalId: string;
  movedAt: string;
}

export type DraftKey = `${number}:${ScheduledPhase}`;
export type RowErrors = Partial<Record<"moved_entity_id" | "moved_at", string>>;

export const draftKey = (participantId: number, phase: ScheduledPhase): DraftKey => `${participantId}:${phase}`;

const str = (value: number | null | undefined) => (value === null || value === undefined ? "" : String(value));
const num = (value: string) => (value ? Number(value) : null);

/** Lokasi yang tersimpan di server, dalam bentuk isian. */
export function savedDraft(row: PlacementSheetRow, phase: ScheduledPhase): RowDraft {
  const first = row.placements[phase].find((s) => s.sequence === 1);
  const second = row.placements[phase].find((s) => s.sequence === 2);
  return {
    entityId: str(first?.entity_id),
    operationalId: str(first?.entity_operational_id),
    movedEntityId: str(second?.entity_id),
    movedOperationalId: str(second?.entity_operational_id),
    movedAt: second?.moved_at ?? "",
  };
}

export function sameDraft(a: RowDraft, b: RowDraft): boolean {
  return (
    a.entityId === b.entityId &&
    a.operationalId === b.operationalId &&
    a.movedEntityId === b.movedEntityId &&
    a.movedOperationalId === b.movedOperationalId &&
    a.movedAt === b.movedAt
  );
}

/** Tanggal ISO + n hari, tanpa geser zona waktu. */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * Aturan sama dengan backend: lokasi kedua butuh lokasi awal, harus beda dari
 * lokasi awal, dan wajib punya tanggal pindah setelah hari pertama tahap
 * sampai hari terakhirnya.
 */
export function validateDraft(
  draft: RowDraft,
  phase: ScheduledPhase,
  schedule: BatchPhaseSchedule | undefined,
): RowErrors {
  const errors: RowErrors = {};
  if (!allowsSecondLocation(phase) || !draft.movedEntityId) return errors;
  if (!draft.entityId) errors.moved_entity_id = "Isi lokasi awal dulu";
  else if (draft.entityId === draft.movedEntityId) errors.moved_entity_id = "Sama dengan lokasi awal";
  if (!draft.movedAt) {
    errors.moved_at = "Tanggal pindah wajib diisi";
  } else if (schedule?.start_date && schedule.end_date) {
    if (draft.movedAt <= schedule.start_date || draft.movedAt > schedule.end_date) {
      errors.moved_at = `Antara ${formatDate(addDays(schedule.start_date, 1))} dan ${formatDate(schedule.end_date)}`;
    }
  }
  return errors;
}

export function toChange(key: DraftKey, draft: RowDraft): PhasePlacementChange {
  const [id, phase] = key.split(":") as [string, ScheduledPhase];
  const entityId = num(draft.entityId);
  const moved = entityId !== null && allowsSecondLocation(phase) ? num(draft.movedEntityId) : null;
  return {
    participant_id: Number(id),
    phase,
    entity_id: entityId,
    entity_operational_id: entityId === null ? null : num(draft.operationalId),
    moved_entity_id: moved,
    moved_entity_operational_id: moved === null ? null : num(draft.movedOperationalId),
    moved_at: moved === null ? null : draft.movedAt || null,
  };
}

/** Error 422 `changes.{i}.{field}` → error per baris (key draft). */
export function mapChangeErrors(apiErrors: ValidationErrors, keys: DraftKey[]): Record<DraftKey, RowErrors> {
  const result: Record<DraftKey, RowErrors> = {};
  for (const [path, messages] of Object.entries(apiErrors)) {
    const m = path.match(/^changes\.(\d+)\.(moved_entity_id|moved_at)$/);
    const key = m ? keys[Number(m[1])] : undefined;
    if (!m || !key) continue;
    result[key] = { ...result[key], [m[2]]: messages[0] };
  }
  return result;
}
