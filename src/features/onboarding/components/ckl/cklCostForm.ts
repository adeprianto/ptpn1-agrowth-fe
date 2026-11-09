import type {
  BatchCklCost,
  CklActivityCost,
  CklActivityKey,
  CklCostPayload,
  ValidationErrors,
} from "../../types/onboarding";
import { CKL_ACTIVITIES, buildCklActivity } from "../../utils/cklCost";

/** Satu baris biaya lain-lain; `key` hanya untuk React, tidak dikirim. */
export interface CklOtherCostForm {
  key: number;
  name: string;
  /** Angka murni tanpa titik; "" = belum diisi */
  amount: string;
}

export interface CklActivityForm {
  activity: CklActivityKey;
  location: string;
  transport_cost: string;
  lodging_cost: string;
  activity_cost: string;
  other_costs: CklOtherCostForm[];
}

export type CklCostForm = CklActivityForm[];

/**
 * Error per isian. Key: `{kegiatan}.location`, `{kegiatan}.transport_cost`,
 * `{kegiatan}.other.{key}.name` / `.amount`.
 */
export type CklCostErrors = Record<string, string>;

export type CklFixedField = "transport_cost" | "lodging_cost" | "activity_cost";

let otherKeySeq = 0;
export const nextOtherKey = () => ++otherKeySeq;

const toDigits = (value: number | null) => (value === null ? "" : String(value));
const toAmount = (digits: string) => (digits === "" ? null : Number(digits));

export const EMPTY_CKL_FORM: CklCostForm = CKL_ACTIVITIES.map((activity) => ({
  activity,
  location: "",
  transport_cost: "",
  lodging_cost: "",
  activity_cost: "",
  other_costs: [],
}));

export function toCklForm(cost: BatchCklCost): CklCostForm {
  return CKL_ACTIVITIES.map((key) => {
    const a = cost.activities.find((x) => x.activity === key);
    if (!a) return EMPTY_CKL_FORM.find((x) => x.activity === key)!;
    return {
      activity: key,
      location: a.location ?? "",
      transport_cost: toDigits(a.transport_cost),
      lodging_cost: toDigits(a.lodging_cost),
      activity_cost: toDigits(a.activity_cost),
      other_costs: a.other_costs.map((c) => ({ key: nextOtherKey(), name: c.name, amount: toDigits(c.amount) })),
    };
  });
}

export function toCklPayload(form: CklCostForm): CklCostPayload {
  return {
    activities: form.map((a) => ({
      activity: a.activity,
      location: a.location.trim() || null,
      transport_cost: toAmount(a.transport_cost),
      lodging_cost: toAmount(a.lodging_cost),
      activity_cost: toAmount(a.activity_cost),
      other_costs: a.other_costs.map((c) => ({ name: c.name.trim(), amount: toAmount(c.amount) })),
    })),
  };
}

/** Isian form dalam bentuk data biaya (lengkap dengan total) untuk ringkasan langsung. */
export function cklFormToActivities(form: CklCostForm): CklActivityCost[] {
  return toCklPayload(form).activities.map(buildCklActivity);
}

export function validateCklForm(form: CklCostForm): CklCostErrors {
  const errors: CklCostErrors = {};
  for (const a of form) {
    if (a.location.length > 255) errors[`${a.activity}.location`] = "Maksimal 255 karakter";
    for (const c of a.other_costs) {
      // baris kosong total dianggap belum selesai diisi, bukan diabaikan
      if (!c.name.trim()) errors[`${a.activity}.other.${c.key}.name`] = "Nama biaya wajib diisi";
      if (c.amount === "") errors[`${a.activity}.other.${c.key}.amount`] = "Nominal wajib diisi";
    }
  }
  return errors;
}

/** Error 422 backend `activities.{i}.other_costs.{j}.name` → key isian form. */
export function mapCklApiErrors(apiErrors: ValidationErrors, form: CklCostForm): CklCostErrors {
  const errors: CklCostErrors = {};
  for (const [path, messages] of Object.entries(apiErrors)) {
    const m = path.match(/^activities\.(\d+)\.(\w+)(?:\.(\d+)\.(\w+))?$/);
    const activity = m ? form[Number(m[1])] : undefined;
    if (!m || !activity) continue;
    const [, , field, otherIdx, otherField] = m;
    const key =
      field === "other_costs" && otherIdx !== undefined
        ? `${activity.activity}.other.${activity.other_costs[Number(otherIdx)]?.key}.${otherField}`
        : `${activity.activity}.${field}`;
    errors[key] = messages[0];
  }
  return errors;
}

/** Gulir ke isian pertama yang bertanda error (ditandai `Field` lewat `data-field-error`). */
export function scrollToFirstFieldError() {
  requestAnimationFrame(() => {
    const field = document.querySelector("[data-field-error]");
    field?.scrollIntoView({ behavior: "smooth", block: "center" });
    field?.querySelector<HTMLElement>("input, select, textarea")?.focus({ preventScroll: true });
  });
}
