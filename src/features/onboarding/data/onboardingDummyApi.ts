import { ApiError } from "@/lib/http-client";
import type {
  ApiPaginatedResponse,
  ApiResponse,
  BatchDetail,
  BatchListItem,
  BatchPayload,
  BatchPhaseSchedule,
  BatchCklCost,
  CklCostPayload,
  PhasePlacementsPayload,
  PlacementSheet,
  PlacementSlot,
  EmployeeLookupItem,
  IdName,
  OnboardingOptions,
  OnboardingPhase,
  OnboardingSummary,
  Option,
  PaginatedData,
  ParticipantDetail,
  ParticipantListItem,
  ParticipantListParams,
  ParticipantLocation,
  ParticipantPayload,
  ParticipantProgressPhase,
  PlacementsPayload,
  ProgressCell,
  ProgressParams,
  ProgressRow,
  ScheduledPhase,
  ValidationErrors,
} from "../types/onboarding";
import {
  BATCH_PHASES,
  PHASE_LABELS,
  SCHEDULED_PHASES,
  allowsSecondLocation,
  calculateAge,
  formatDate,
  getBatchRange,
  getCalendarYear,
  getCurrentPhase,
  getPhaseScheduleStatus,
  todayIso,
} from "../utils/phase";
import {
  EMPLOYEES,
  ENTITIES,
  ONBOARDING_OPTIONS,
  POSITION_TITLES,
  REGIONALS,
} from "./onboardingMasterDummy";
import {
  BATCH_ROWS,
  PARTICIPANT_ROWS,
  type DummyBatchRow,
  type DummyParticipantRow,
  type DummyPlacementRow,
  CKL_COST_ROWS,
  type DummyCklCostRow,
} from "./onboardingDummyData";
import {
  CKL_ACTIVITIES,
  buildCklActivity,
  emptyCklActivity,
  hasAnyCklCost,
  sumCklTotals,
  type CklActivityInput,
} from "../utils/cklCost";

const DELAY_MS = 300;

/**
 * Error dummy memakai `ApiError` asli supaya `useFormSubmit` (pemetaan 422)
 * dan `DetailPageState` (404/403) bekerja sama persis seperti saat sudah
 * tersambung ke backend.
 */
export class DummyApiError extends ApiError {
  constructor(message: string, status: number, errors?: ValidationErrors) {
    super(status, message, errors);
    this.name = "DummyApiError";
  }
}

function respond<T>(data: T, message: string): Promise<ApiResponse<T>> {
  return new Promise((resolve) => {
    setTimeout(() => resolve({ success: true, message, data }), DELAY_MS);
  });
}

function fail(
  message: string,
  status: number,
  errors?: ValidationErrors,
): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(
      () => reject(new DummyApiError(message, status, errors)),
      DELAY_MS,
    );
  });
}

function paginate<T>(items: T[], page = 1, perPage = 10): PaginatedData<T> {
  const total = items.length;
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(1, page), lastPage);
  const startIdx = (current - 1) * perPage;
  const slice = items.slice(startIdx, startIdx + perPage);
  return {
    data: slice,
    meta: {
      current_page: current,
      last_page: lastPage,
      per_page: perPage,
      total,
      from: slice.length ? startIdx + 1 : null,
      to: slice.length ? startIdx + slice.length : null,
    },
  };
}

function nextId(rows: { id: number }[]): number {
  return rows.reduce((max, r) => Math.max(max, r.id), 0) + 1;
}

const batches: DummyBatchRow[] = structuredClone(BATCH_ROWS);
const participants: DummyParticipantRow[] = structuredClone(PARTICIPANT_ROWS);
const cklCosts: DummyCklCostRow[] = structuredClone(CKL_COST_ROWS);

/** Isian biaya dua kegiatan CKL satu batch; kegiatan yang belum ada dianggap kosong. */
function cklInputsOf(batchId: number): CklActivityInput[] {
  const row = cklCosts.find((r) => r.batch_id === batchId);
  return CKL_ACTIVITIES.map(
    (key) => row?.activities.find((x) => x.activity === key) ?? emptyCklActivity(key),
  );
}

function toBatchCklCost(b: DummyBatchRow): BatchCklCost {
  const activities = cklInputsOf(b.id).map(buildCklActivity);
  return {
    batch: { id: b.id, name: b.name },
    activities,
    totals: sumCklTotals(activities),
  };
}

function toOption<T extends string>(options: Option<T>[], value: T): Option<T> {
  return options.find((o) => o.value === value) ?? { value, label: value };
}

function toOptionOrNull<T extends string>(
  options: Option<T>[],
  value: T | null,
): Option<T> | null {
  return value ? toOption(options, value) : null;
}

function entityRef(id: number | null): IdName | null {
  const e = ENTITIES.find((x) => x.id === id);
  return e ? { id: e.id, name: e.name } : null;
}

function regionalOfEntity(id: number | null): IdName | null {
  const e = ENTITIES.find((x) => x.id === id);
  if (!e) return null;
  const r = REGIONALS.find((x) => x.id === e.regional_id);
  return r ? { ...r } : null;
}

function commodityOf(entityOperationalId: number | null): string | null {
  if (entityOperationalId === null) return null;
  for (const e of ENTITIES) {
    const op = e.operationals.find((o) => o.id === entityOperationalId);
    if (op) return op.commodity;
  }
  return null;
}

function positionTitleRef(id: number | null): IdName | null {
  const t = POSITION_TITLES.find((x) => x.id === id);
  return t ? { ...t } : null;
}

function placementsOf(
  p: DummyParticipantRow,
  phase: OnboardingPhase,
): DummyPlacementRow[] {
  return p.placements
    .filter((x) => x.phase === phase)
    .sort((a, b) => a.sequence - b.sequence);
}

function primaryPlacement(
  p: DummyParticipantRow,
  phase: OnboardingPhase,
): DummyPlacementRow | null {
  return (
    p.placements.find((x) => x.phase === phase && x.sequence === 1) ?? null
  );
}

/** Tahap dianggap terisi kalau baris sequence 1 ada (entity boleh null). */
function filledPhases(p: DummyParticipantRow): ScheduledPhase[] {
  return SCHEDULED_PHASES.filter(
    (phase) => primaryPlacement(p, phase) !== null,
  );
}

function lastPhaseOf(p: DummyParticipantRow): ScheduledPhase | null {
  const filled = filledPhases(p);
  return filled[filled.length - 1] ?? null;
}

function realizationDiffers(p: DummyParticipantRow): boolean {
  const appointment = primaryPlacement(p, "appointment")?.entity_id ?? null;
  const realization = primaryPlacement(p, "realization")?.entity_id ?? null;
  return (
    appointment !== null && realization !== null && appointment !== realization
  );
}

function originEntityId(p: DummyParticipantRow): number | null {
  return primaryPlacement(p, "previous")?.entity_id ?? null;
}

function matchesSearch(p: DummyParticipantRow, search?: string): boolean {
  const q = search?.trim().toLowerCase();
  if (!q) return true;
  return p.nama_lengkap.toLowerCase().includes(q) || p.nik_sap.includes(q);
}

function findBatch(id: number): DummyBatchRow | undefined {
  return batches.find((b) => b.id === id);
}

/** Jadwal batch lengkap: CKL + lima tahap CKP. */
function batchSchedules(b: DummyBatchRow): BatchPhaseSchedule[] {
  return BATCH_PHASES.map((phase) => {
    const s = b.phases.find((x) => x.phase === phase);
    return {
      phase,
      label: PHASE_LABELS[phase],
      start_date: s?.start_date ?? null,
      end_date: s?.end_date ?? null,
    };
  });
}

function toBatchListItem(b: DummyBatchRow): BatchListItem {
  const phases = batchSchedules(b);
  const range = getBatchRange(phases);
  const current = getCurrentPhase(phases);
  return {
    id: b.id,
    name: b.name,
    status: toOption(ONBOARDING_OPTIONS.batch_statuses, b.status),
    calendar_year: getCalendarYear(phases),
    start_date: range.start_date,
    end_date: range.end_date,
    participants_count: participants.filter((p) => p.batch_id === b.id).length,
    ckl_cost_total: hasAnyCklCost(cklInputsOf(b.id))
      ? sumCklTotals(cklInputsOf(b.id).map(buildCklActivity)).grand_total
      : null,
    current_phase: current
      ? { value: current, label: PHASE_LABELS[current] }
      : null,
  };
}

function toBatchDetail(b: DummyBatchRow): BatchDetail {
  const phases = batchSchedules(b);
  return {
    id: b.id,
    name: b.name,
    status: toOption(ONBOARDING_OPTIONS.batch_statuses, b.status),
    calendar_year: getCalendarYear(phases),
    phases,
  };
}

function toLocation(row: DummyPlacementRow): ParticipantLocation {
  return {
    sequence: row.sequence,
    entity: entityRef(row.entity_id),
    regional: regionalOfEntity(row.entity_id),
    commodity: commodityOf(row.entity_operational_id),
    moved_at: row.sequence === 2 ? row.moved_at : null,
  };
}

function toListItem(p: DummyParticipantRow): ParticipantListItem {
  const isInternal = p.recruitment_source === "internal";
  const originId = originEntityId(p);
  const last = lastPhaseOf(p);
  return {
    id: p.id,
    nik_sap: p.nik_sap,
    nama_lengkap: p.nama_lengkap,
    jenis_kelamin: p.jenis_kelamin,
    umur: calculateAge(p.tanggal_lahir),
    current_field: toOptionOrNull(ONBOARDING_OPTIONS.fields, p.current_field),
    recruitment_source: toOption(
      ONBOARDING_OPTIONS.recruitment_sources,
      p.recruitment_source,
    ),
    origin: {
      position_title: isInternal
        ? (positionTitleRef(p.previous_position_title_id)?.name ?? null)
        : null,
      entity: isInternal ? (entityRef(originId)?.name ?? null) : null,
      regional: isInternal ? (regionalOfEntity(originId)?.name ?? null) : null,
      recruitment_origin: isInternal ? null : p.recruitment_origin,
    },
    last_phase: last
      ? {
          value: last,
          label: PHASE_LABELS[last],
          step: filledPhases(p).length,
          total: SCHEDULED_PHASES.length,
        }
      : null,
  };
}

function toDetail(p: DummyParticipantRow): ParticipantDetail {
  const batch = findBatch(p.batch_id);
  const schedules = batch ? batchSchedules(batch) : [];
  const previous = primaryPlacement(p, "previous");
  const isInternal = p.recruitment_source === "internal";

  return {
    id: p.id,
    batch: batch ? { id: batch.id, name: batch.name } : null,
    employee_id: p.employee_id,
    nik_sap: p.nik_sap,
    nik: p.nik,
    nama_lengkap: p.nama_lengkap,
    jenis_kelamin: p.jenis_kelamin,
    tempat_lahir: p.tempat_lahir,
    tanggal_lahir: p.tanggal_lahir,
    umur: calculateAge(p.tanggal_lahir),
    agama: toOption(ONBOARDING_OPTIONS.religions, p.agama),
    strata: toOption(ONBOARDING_OPTIONS.strata, p.strata),
    jurusan: p.jurusan,
    universitas: p.universitas,
    previous_field: toOptionOrNull(ONBOARDING_OPTIONS.fields, p.previous_field),
    current_field: toOptionOrNull(ONBOARDING_OPTIONS.fields, p.current_field),
    recruitment_source: toOption(
      ONBOARDING_OPTIONS.recruitment_sources,
      p.recruitment_source,
    ),
    recruitment_origin: p.recruitment_origin,
    origin: isInternal
      ? {
          position_title: positionTitleRef(p.previous_position_title_id),
          entity: entityRef(previous?.entity_id ?? null),
          regional: regionalOfEntity(previous?.entity_id ?? null),
          commodity: commodityOf(previous?.entity_operational_id ?? null),
        }
      : null,
    ktp_address: p.ktp_address,
    domicile_address: p.domicile_address,
    phone: p.phone,
    progress: SCHEDULED_PHASES.map((phase) => {
      const s = schedules.find((x) => x.phase === phase);
      const item: ParticipantProgressPhase = {
        phase,
        label: PHASE_LABELS[phase],
        schedule: {
          start_date: s?.start_date ?? null,
          end_date: s?.end_date ?? null,
        },
        locations: placementsOf(p, phase).map(toLocation),
      };
      if (phase === "realization")
        item.differs_from_appointment = realizationDiffers(p);
      return item;
    }),
  };
}

function toProgressRow(p: DummyParticipantRow): ProgressRow {
  const cells = Object.fromEntries(
    SCHEDULED_PHASES.map((phase) => [
      phase,
      placementsOf(p, phase).map(
        (row): ProgressCell => ({
          sequence: row.sequence,
          entity: entityRef(row.entity_id)?.name ?? null,
          regional: regionalOfEntity(row.entity_id)?.name ?? null,
          moved_at: row.sequence === 2 ? row.moved_at : null,
        }),
      ),
    ]),
  ) as Record<ScheduledPhase, ProgressCell[]>;

  return {
    id: p.id,
    nama_lengkap: p.nama_lengkap,
    recruitment_source: p.recruitment_source,
    cells,
    step: filledPhases(p).length,
    realization_differs: realizationDiffers(p),
  };
}

function collector() {
  const errors: ValidationErrors = {};
  const add = (key: string, message: string) => {
    (errors[key] ??= []).push(message);
  };
  return { errors, add, hasErrors: () => Object.keys(errors).length > 0 };
}

function normalizeBatchPhases(payload: BatchPayload): DummyBatchRow["phases"] {
  return BATCH_PHASES.map((phase) => {
    const s = payload.phases.find((x) => x.phase === phase);
    return {
      phase,
      start_date: s?.start_date || null,
      end_date: s?.end_date || null,
    };
  });
}

function validateBatch(payload: BatchPayload): ValidationErrors | null {
  const { errors, add, hasErrors } = collector();
  if (!payload.name.trim()) add("name", "Nama batch wajib diisi.");

  normalizeBatchPhases(payload).forEach((ph) => {
    if (ph.start_date && ph.end_date && ph.end_date < ph.start_date) {
      add(
        `phases.${ph.phase}.end_date`,
        "Tanggal selesai tidak boleh sebelum tanggal mulai.",
      );
    }
    if (payload.status !== "draft" && (!ph.start_date || !ph.end_date)) {
      add(
        `phases.${ph.phase}.start_date`,
        "Semua tahap wajib punya tanggal sebelum batch berjalan.",
      );
    }
  });

  return hasErrors() ? errors : null;
}

function validateParticipant(
  payload: ParticipantPayload,
  ignoreId?: number,
): ValidationErrors | null {
  const { errors, add, hasErrors } = collector();

  if (!findBatch(payload.batch_id)) add("batch_id", "Batch tidak ditemukan.");
  if (!payload.nik_sap.trim()) add("nik_sap", "NIK SAP wajib diisi.");
  if (
    participants.some(
      (p) => p.nik_sap === payload.nik_sap.trim() && p.id !== ignoreId,
    )
  ) {
    add("nik_sap", "NIK SAP sudah terdaftar.");
  }
  if (!payload.nama_lengkap.trim())
    add("nama_lengkap", "Nama lengkap wajib diisi.");

  if (
    payload.recruitment_source === "eksternal" &&
    !payload.recruitment_origin?.trim()
  ) {
    add(
      "recruitment_origin",
      "Asal rekrutmen wajib diisi untuk peserta eksternal.",
    );
  }
  if (
    payload.recruitment_source === "internal" &&
    !payload.previous_entity_id
  ) {
    add(
      "previous_entity_id",
      "Entitas asal wajib diisi untuk peserta internal.",
    );
  }

  return hasErrors() ? errors : null;
}

function normalizePhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("62")) digits = `0${digits.slice(2)}`;
  else if (digits.startsWith("8")) digits = `0${digits}`;
  return digits;
}

function fieldsFromPayload(
  payload: ParticipantPayload,
): Omit<DummyParticipantRow, "id" | "placements"> {
  const isInternal = payload.recruitment_source === "internal";
  return {
    batch_id: payload.batch_id,
    employee_id: isInternal ? (payload.employee_id ?? null) : null,
    nik_sap: payload.nik_sap.trim(),
    nik: payload.nik.trim(),
    nama_lengkap: payload.nama_lengkap.trim(),
    jenis_kelamin: payload.jenis_kelamin,
    tempat_lahir: payload.tempat_lahir,
    tanggal_lahir: payload.tanggal_lahir,
    agama: payload.agama,
    strata: payload.strata,
    jurusan: payload.jurusan ?? null,
    universitas: payload.universitas ?? null,
    previous_field: payload.previous_field ?? null,
    current_field: payload.current_field ?? null,
    previous_position_title_id: isInternal
      ? (payload.previous_position_title_id ?? null)
      : null,
    recruitment_source: payload.recruitment_source,
    recruitment_origin: isInternal
      ? null
      : (payload.recruitment_origin?.trim() ?? null),
    ktp_address: payload.ktp_address,
    domicile_address: payload.domicile_address,
    phone: normalizePhone(payload.phone),
  };
}

function previousPlacements(payload: ParticipantPayload): DummyPlacementRow[] {
  if (payload.recruitment_source !== "internal" || !payload.previous_entity_id)
    return [];
  return [
    {
      phase: "previous",
      sequence: 1,
      entity_id: payload.previous_entity_id,
      entity_operational_id: payload.previous_entity_operational_id ?? null,
      moved_at: null,
    },
  ];
}

// TODO: GET /api/v1/onboarding/options
export function getOnboardingOptions(): Promise<
  ApiResponse<OnboardingOptions>
> {
  return respond(ONBOARDING_OPTIONS, "Opsi onboarding berhasil diambil");
}

// TODO: GET /api/v1/onboarding/summary?batch_id=
export function getOnboardingSummary(
  batchId?: number,
): Promise<ApiResponse<OnboardingSummary>> {
  const batch = batchId
    ? findBatch(batchId)
    : (batches.find((b) => b.status === "berjalan") ?? batches[0]);
  if (!batch) return fail("Batch tidak ditemukan", 404);

  const rows = participants.filter((p) => p.batch_id === batch.id);
  const internal = rows.filter((p) => p.recruitment_source === "internal");
  const eksternal = rows.filter((p) => p.recruitment_source === "eksternal");
  const phases = batchSchedules(batch);
  const today = todayIso();

  const realizationCounts = new Map<number, number>();
  rows.forEach((p) => {
    const regional = regionalOfEntity(
      primaryPlacement(p, "realization")?.entity_id ?? null,
    );
    if (regional)
      realizationCounts.set(
        regional.id,
        (realizationCounts.get(regional.id) ?? 0) + 1,
      );
  });

  const summary: OnboardingSummary = {
    batch: {
      id: batch.id,
      name: batch.name,
      status: batch.status,
      calendar_year: getCalendarYear(phases),
    },
    totals: {
      participants: rows.length,
      internal: internal.length,
      eksternal: eksternal.length,
      internal_origin_entities: new Set(
        internal.map(originEntityId).filter((id): id is number => id !== null),
      ).size,
      external_origins: new Set(
        eksternal
          .map((p) => p.recruitment_origin?.trim().toLowerCase())
          .filter((o): o is string => !!o),
      ).size,
    },
    calendar: phases.map((ph) => ({
      ...ph,
      status: getPhaseScheduleStatus(ph.start_date, ph.end_date, today),
    })),
    phase_progress: SCHEDULED_PHASES.map((phase) => ({
      phase,
      label: PHASE_LABELS[phase],
      filled: rows.filter((p) => primaryPlacement(p, phase) !== null).length,
    })),
    realization_differs_count: rows.filter(realizationDiffers).length,
    by_field: ONBOARDING_OPTIONS.fields
      .map((f) => ({
        value: f.value,
        label: f.label,
        internal: internal.filter((p) => p.current_field === f.value).length,
        eksternal: eksternal.filter((p) => p.current_field === f.value).length,
      }))
      .filter((f) => f.internal + f.eksternal > 0),
    realization_by_regional: REGIONALS.filter((r) =>
      realizationCounts.has(r.id),
    ).map((r) => ({
      regional: { ...r },
      count: realizationCounts.get(r.id) ?? 0,
    })),
  };

  return respond(summary, "Ringkasan onboarding berhasil diambil");
}

// TODO: GET /api/v1/onboarding/batches
export function getBatches(): Promise<ApiResponse<BatchListItem[]>> {
  const items = [...batches].sort((a, b) => b.id - a.id).map(toBatchListItem);
  return respond(items, "Daftar batch berhasil diambil");
}

// TODO: GET /api/v1/onboarding/batches/{id}
export function getBatch(id: number): Promise<ApiResponse<BatchDetail>> {
  const batch = findBatch(id);
  if (!batch) return fail("Batch tidak ditemukan", 404);
  return respond(toBatchDetail(batch), "Detail batch berhasil diambil");
}

// TODO: POST /api/v1/onboarding/batches
export function createBatch(
  payload: BatchPayload,
): Promise<ApiResponse<BatchDetail>> {
  const errors = validateBatch(payload);
  if (errors) return fail("Data yang diberikan tidak valid.", 422, errors);

  const row: DummyBatchRow = {
    id: nextId(batches),
    name: payload.name.trim(),
    status: payload.status,
    phases: normalizeBatchPhases(payload),
  };
  batches.push(row);
  return respond(toBatchDetail(row), "Batch berhasil dibuat");
}

// TODO: PUT /api/v1/onboarding/batches/{id}
export function updateBatch(
  id: number,
  payload: BatchPayload,
): Promise<ApiResponse<BatchDetail>> {
  const batch = findBatch(id);
  if (!batch) return fail("Batch tidak ditemukan", 404);

  const errors = validateBatch(payload);
  if (errors) return fail("Data yang diberikan tidak valid.", 422, errors);

  batch.name = payload.name.trim();
  batch.status = payload.status;
  batch.phases = normalizeBatchPhases(payload);
  return respond(toBatchDetail(batch), "Batch berhasil diperbarui");
}

// TODO: GET /api/v1/onboarding/batches/{id}/ckl-costs
export function getBatchCklCost(
  batchId: number,
): Promise<ApiResponse<BatchCklCost>> {
  const batch = findBatch(batchId);
  if (!batch) return fail("Batch tidak ditemukan", 404);
  return respond(toBatchCklCost(batch), "Biaya CKL berhasil diambil");
}

function validateCklCost(payload: CklCostPayload): ValidationErrors | null {
  const { errors, add, hasErrors } = collector();
  const isAmount = (v: number | null) => v === null || (Number.isInteger(v) && v >= 0);

  payload.activities.forEach((a, i) => {
    if (!CKL_ACTIVITIES.includes(a.activity)) {
      add(`activities.${i}.activity`, "Kegiatan CKL tidak valid.");
    }
    if ((a.location ?? "").length > 255) {
      add(`activities.${i}.location`, "Lokasi maksimal 255 karakter.");
    }
    for (const field of ["transport_cost", "lodging_cost", "activity_cost"] as const) {
      if (!isAmount(a[field])) add(`activities.${i}.${field}`, "Nominal tidak valid.");
    }
    a.other_costs.forEach((c, j) => {
      if (!c.name.trim()) add(`activities.${i}.other_costs.${j}.name`, "Nama biaya wajib diisi.");
      if (c.amount === null) add(`activities.${i}.other_costs.${j}.amount`, "Nominal wajib diisi.");
      else if (!isAmount(c.amount)) add(`activities.${i}.other_costs.${j}.amount`, "Nominal tidak valid.");
    });
  });
  return hasErrors() ? errors : null;
}

// TODO: PUT /api/v1/onboarding/batches/{id}/ckl-costs
export function saveBatchCklCost(
  batchId: number,
  payload: CklCostPayload,
): Promise<ApiResponse<BatchCklCost>> {
  const batch = findBatch(batchId);
  if (!batch) return fail("Batch tidak ditemukan", 404);

  const errors = validateCklCost(payload);
  if (errors) return fail("Data yang diberikan tidak valid.", 422, errors);

  const activities = CKL_ACTIVITIES.map((key) => {
    const a = payload.activities.find((x) => x.activity === key) ?? emptyCklActivity(key);
    return {
      ...a,
      location: a.location?.trim() || null,
      other_costs: a.other_costs.map((c) => ({ name: c.name.trim(), amount: c.amount })),
    };
  });
  const row = cklCosts.find((r) => r.batch_id === batchId);
  if (row) row.activities = activities;
  else cklCosts.push({ batch_id: batchId, activities });

  return respond(toBatchCklCost(batch), "Biaya CKL berhasil disimpan");
}

// TODO: GET /api/v1/onboarding/participants
export function getParticipants(
  params: ParticipantListParams = {},
): Promise<ApiPaginatedResponse<ParticipantListItem>> {
  const rows = participants.filter(
    (p) =>
      (!params.batch_id || p.batch_id === params.batch_id) &&
      matchesSearch(p, params.search) &&
      (!params.recruitment_source ||
        p.recruitment_source === params.recruitment_source) &&
      (!params.current_field || p.current_field === params.current_field) &&
      (!params.regional_id ||
        regionalOfEntity(originEntityId(p))?.id === params.regional_id),
  );
  return respond(
    paginate(rows.map(toListItem), params.page, params.per_page),
    "Daftar CKP berhasil diambil",
  );
}

// TODO: GET /api/v1/onboarding/participants/{id}
export function getParticipant(
  id: number,
): Promise<ApiResponse<ParticipantDetail>> {
  const row = participants.find((p) => p.id === id);
  if (!row) return fail("CKP tidak ditemukan", 404);
  return respond(toDetail(row), "Detail CKP berhasil diambil");
}

// TODO: POST /api/v1/onboarding/participants
export function createParticipant(
  payload: ParticipantPayload,
): Promise<ApiResponse<ParticipantDetail>> {
  const errors = validateParticipant(payload);
  if (errors) return fail("Data yang diberikan tidak valid.", 422, errors);

  const row: DummyParticipantRow = {
    id: nextId(participants),
    ...fieldsFromPayload(payload),
    placements: previousPlacements(payload),
  };
  participants.push(row);
  return respond(toDetail(row), "CKP berhasil ditambahkan");
}

// TODO: PUT /api/v1/onboarding/participants/{id}
export function updateParticipant(
  id: number,
  payload: ParticipantPayload,
): Promise<ApiResponse<ParticipantDetail>> {
  const row = participants.find((p) => p.id === id);
  if (!row) return fail("CKP tidak ditemukan", 404);

  const errors = validateParticipant(payload, id);
  if (errors) return fail("Data yang diberikan tidak valid.", 422, errors);

  Object.assign(row, fieldsFromPayload(payload));
  row.placements = [
    ...row.placements.filter((x) => x.phase !== "previous"),
    ...previousPlacements(payload),
  ];
  return respond(toDetail(row), "Data CKP berhasil diperbarui");
}

/** Jadwal satu tahap CKP di batch milik peserta. */
function phaseScheduleOf(batchId: number, phase: ScheduledPhase) {
  return findBatch(batchId)?.phases.find((x) => x.phase === phase) ?? null;
}

const PHASE_SHORT: Record<ScheduledPhase, string> = {
  field_learning: "Field Learning",
  project_assignment: "Project Assignment",
  ojt: "OJT",
  appointment: "Pengangkatan",
  realization: "Realisasi",
};

/**
 * Aturan lokasi kedua: butuh lokasi awal, beda dari lokasi awal, dan wajib
 * punya tanggal pindah di dalam jadwal tahap (tidak boleh di hari pertama,
 * karena itu berarti lokasi awalnya tidak pernah ditempati).
 */
function validateMove(
  batchId: number,
  phase: ScheduledPhase,
  entityId: number | null,
  movedEntityId: number | null,
  movedAt: string | null | undefined,
): { moved_entity_id?: string; moved_at?: string } {
  if (movedEntityId === null) return {};
  const errors: { moved_entity_id?: string; moved_at?: string } = {};
  if (!allowsSecondLocation(phase)) {
    errors.moved_entity_id = "Lokasi kedua hanya untuk Field Learning, Project Assignment, dan OJT.";
  } else if (entityId === null) {
    errors.moved_entity_id = "Isi lokasi awal dulu.";
  } else if (entityId === movedEntityId) {
    errors.moved_entity_id = "Lokasi pindah sama dengan lokasi awal.";
  }
  const schedule = phaseScheduleOf(batchId, phase);
  if (!movedAt) {
    errors.moved_at = "Tanggal pindah wajib diisi.";
  } else if (schedule?.start_date && schedule.end_date) {
    if (movedAt <= schedule.start_date || movedAt > schedule.end_date) {
      errors.moved_at = `Harus setelah ${formatDate(schedule.start_date)} dan paling lambat ${formatDate(schedule.end_date)} (jadwal ${PHASE_SHORT[phase]}).`;
    }
  }
  return errors;
}

export function saveParticipantPlacements(
  id: number,
  payload: PlacementsPayload,
): Promise<ApiResponse<ParticipantDetail>> {
  const row = participants.find((p) => p.id === id);
  if (!row) return fail("CKP tidak ditemukan", 404);

  const { errors, add, hasErrors } = collector();
  payload.placements.forEach((pl, i) => {
    if (!SCHEDULED_PHASES.includes(pl.phase)) {
      add(`placements.${i}.phase`, "Tahap tidak valid.");
    }
    if (pl.sequence === 2 && !allowsSecondLocation(pl.phase)) {
      add(
        `placements.${i}.sequence`,
        "Lokasi kedua hanya untuk Field Learning, Project Assignment, dan OJT.",
      );
    }
    if (pl.sequence === 2) {
      const first = payload.placements.find((o) => o.phase === pl.phase && o.sequence === 1);
      const move = validateMove(row.batch_id, pl.phase, first?.entity_id ?? null, pl.entity_id, pl.moved_at);
      if (move.moved_at) add(`placements.${i}.moved_at`, move.moved_at);
      if (move.moved_entity_id && first) add(`placements.${i}.entity_id`, move.moved_entity_id);
    }
    if (
      pl.sequence === 2 &&
      !payload.placements.some((o) => o.phase === pl.phase && o.sequence === 1)
    ) {
      add(
        `placements.${i}.sequence`,
        "Lokasi kedua butuh lokasi awal di tahap yang sama.",
      );
    }
    if (
      payload.placements.some(
        (o, j) => j < i && o.phase === pl.phase && o.sequence === pl.sequence,
      )
    ) {
      add(`placements.${i}.sequence`, "Lokasi untuk tahap ini sudah ada.");
    }
  });
  if (hasErrors()) return fail("Data yang diberikan tidak valid.", 422, errors);

  row.placements = [
    ...row.placements.filter((x) => x.phase === "previous"),
    ...payload.placements.map(
      (pl): DummyPlacementRow => ({
        phase: pl.phase,
        sequence: pl.sequence,
        entity_id: pl.entity_id,
        entity_operational_id: pl.entity_operational_id,
        moved_at: pl.sequence === 2 ? (pl.moved_at ?? null) : null,
      }),
    ),
  ];
  return respond(toDetail(row), "Progress onboarding berhasil disimpan");
}

// TODO: GET /api/v1/onboarding/batches/{id}/placements
export function getPlacementSheet(batchId: number): Promise<ApiResponse<PlacementSheet>> {
  const batch = findBatch(batchId);
  if (!batch) return fail("Batch tidak ditemukan", 404);
  const toSlot = (x: DummyPlacementRow): PlacementSlot => ({
    sequence: x.sequence,
    entity_id: x.entity_id,
    entity_operational_id: x.entity_operational_id,
    moved_at: x.sequence === 2 ? x.moved_at : null,
  });
  return respond(
    {
      batch: { id: batch.id, name: batch.name },
      schedules: batchSchedules(batch).filter((s): s is BatchPhaseSchedule & { phase: ScheduledPhase } =>
        (SCHEDULED_PHASES as string[]).includes(s.phase),
      ),
      rows: participants
        .filter((p) => p.batch_id === batchId)
        .map((p) => ({
          id: p.id,
          nama_lengkap: p.nama_lengkap,
          nik_sap: p.nik_sap,
          recruitment_source: p.recruitment_source,
          placements: Object.fromEntries(
            SCHEDULED_PHASES.map((phase) => [phase, placementsOf(p, phase).map(toSlot)]),
          ) as Record<ScheduledPhase, PlacementSlot[]>,
        })),
    },
    "Lokasi per tahap berhasil diambil",
  );
}

// TODO: PUT /api/v1/onboarding/batches/{id}/placements
/** Simpan lokasi beberapa CKP sekaligus; tiap perubahan mengganti lokasi satu tahap satu CKP. */
export function savePhasePlacements(
  batchId: number,
  payload: PhasePlacementsPayload,
): Promise<ApiResponse<PlacementSheet>> {
  if (!findBatch(batchId)) return fail("Batch tidak ditemukan", 404);

  const { errors, add, hasErrors } = collector();
  payload.changes.forEach((c, i) => {
    const row = participants.find((p) => p.id === c.participant_id && p.batch_id === batchId);
    if (!row) return add(`changes.${i}.participant_id`, "CKP tidak ada di batch ini.");
    if (!SCHEDULED_PHASES.includes(c.phase)) return add(`changes.${i}.phase`, "Tahap tidak valid.");
    const move = validateMove(batchId, c.phase, c.entity_id, c.moved_entity_id, c.moved_at);
    if (move.moved_entity_id) add(`changes.${i}.moved_entity_id`, move.moved_entity_id);
    if (move.moved_at) add(`changes.${i}.moved_at`, move.moved_at);
  });
  if (hasErrors()) return fail("Data yang diberikan tidak valid.", 422, errors);

  for (const c of payload.changes) {
    const row = participants.find((p) => p.id === c.participant_id)!;
    const next: DummyPlacementRow[] = [];
    if (c.entity_id !== null) {
      next.push({ phase: c.phase, sequence: 1, entity_id: c.entity_id, entity_operational_id: c.entity_operational_id, moved_at: null });
      if (c.moved_entity_id !== null) {
        next.push({ phase: c.phase, sequence: 2, entity_id: c.moved_entity_id, entity_operational_id: c.moved_entity_operational_id, moved_at: c.moved_at });
      }
    }
    row.placements = [...row.placements.filter((x) => x.phase !== c.phase), ...next];
  }
  return getPlacementSheet(batchId);
}

// TODO: GET /api/v1/onboarding/progress
export function getProgress(
  params: ProgressParams = {},
): Promise<ApiPaginatedResponse<ProgressRow>> {
  const rows = participants.filter(
    (p) =>
      (!params.batch_id || p.batch_id === params.batch_id) &&
      matchesSearch(p, params.search) &&
      (!params.last_phase || lastPhaseOf(p) === params.last_phase) &&
      (!params.realization_regional_id ||
        regionalOfEntity(primaryPlacement(p, "realization")?.entity_id ?? null)
          ?.id === params.realization_regional_id) &&
      (!params.realization_differs || realizationDiffers(p)),
  );
  return respond(
    paginate(rows.map(toProgressRow), params.page, params.per_page),
    "Progress onboarding berhasil diambil",
  );
}

// TODO: GET /api/v1/onboarding/employee-lookup?search=
export function lookupEmployees(
  search: string,
): Promise<ApiResponse<EmployeeLookupItem[]>> {
  const q = search.trim().toLowerCase();
  if (q.length < 2) return respond([], "Pencarian pegawai berhasil");

  const items = EMPLOYEES.filter(
    (e) => e.nama_lengkap.toLowerCase().includes(q) || e.nik_sap.includes(q),
  )
    .slice(0, 10)
    .map(
      (e): EmployeeLookupItem => ({
        employee_id: e.id,
        nik_sap: e.nik_sap,
        nama_lengkap: e.nama_lengkap,
        jenis_kelamin: e.jenis_kelamin,
        tempat_lahir: e.tempat_lahir,
        tanggal_lahir: e.tanggal_lahir,
        position_title: positionTitleRef(e.position_title_id),
        entity: entityRef(e.entity_id),
        entity_operational:
          e.entity_operational_id === null
            ? null
            : {
                id: e.entity_operational_id,
                commodity: commodityOf(e.entity_operational_id),
              },
        regional: regionalOfEntity(e.entity_id),
      }),
    );

  return respond(items, "Pencarian pegawai berhasil");
}

// ============================================================
// Opsi master untuk dropdown form (entity, jabatan, regional).
// TODO: ganti ke API Organisasi (entity options, position titles, regionals)
// saat backend onboarding siap; id dummy di sini tidak sama dengan id asli.
// ============================================================

export interface EntityOptionItem {
  id: number;
  name: string;
  regional: IdName | null;
  operationals: { id: number; commodity: string }[];
}

export function getEntityOptions(): Promise<ApiResponse<EntityOptionItem[]>> {
  return respond(
    ENTITIES.map((e) => ({
      id: e.id,
      name: e.name,
      regional: regionalOfEntity(e.id),
      operationals: e.operationals.map((o) => ({ ...o })),
    })),
    "Opsi entity berhasil diambil",
  );
}

export function getPositionTitleOptions(): Promise<ApiResponse<IdName[]>> {
  return respond(
    POSITION_TITLES.map((t) => ({ ...t })),
    "Opsi jabatan berhasil diambil",
  );
}

export function getRegionalOptions(): Promise<ApiResponse<IdName[]>> {
  return respond(
    REGIONALS.map((r) => ({ ...r })),
    "Opsi regional berhasil diambil",
  );
}
