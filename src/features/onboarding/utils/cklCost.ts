import type {
  CklActivityCost,
  CklActivityKey,
  CklCostPayload,
  CklCostTotals,
  CklOtherCost,
} from "../types/onboarding";

/** Urutan kegiatan biaya onboarding: dua kegiatan CKL, lalu Field Learning. */
export const CKL_ACTIVITIES: CklActivityKey[] = ["bela_negara_holding", "sub_holding", "field_learning"];

export const CKL_ACTIVITY_LABELS: Record<CklActivityKey, string> = {
  bela_negara_holding: "Bela Negara & CKL Holding",
  sub_holding: "CKL Sub Holding",
  field_learning: "Field Learning",
};

/** Tiga biaya tetap per kegiatan; biaya lain-lain diisi sebagai daftar terpisah. */
export const CKL_FIXED_COSTS = [
  { field: "transport_cost", total: "transport", label: "Transportasi peserta" },
  { field: "lodging_cost", total: "lodging", label: "Penginapan peserta" },
  { field: "activity_cost", total: "activity", label: "Biaya kegiatan" },
] as const satisfies readonly {
  field: keyof CklActivityCost;
  total: keyof CklCostTotals;
  label: string;
}[];

export type CklActivityInput = CklCostPayload["activities"][number];

export function emptyCklActivity(activity: CklActivityKey): CklActivityInput {
  return {
    activity,
    location: null,
    transport_cost: null,
    lodging_cost: null,
    activity_cost: null,
    other_costs: [],
  };
}

export function sumOtherCosts(costs: CklOtherCost[]): number {
  return costs.reduce((sum, c) => sum + (c.amount ?? 0), 0);
}

/** Lengkapi isian satu kegiatan dengan label dan total-nya. */
export function buildCklActivity(input: CklActivityInput): CklActivityCost {
  const fixed = (input.transport_cost ?? 0) + (input.lodging_cost ?? 0) + (input.activity_cost ?? 0);
  return {
    ...input,
    label: CKL_ACTIVITY_LABELS[input.activity],
    total: fixed + sumOtherCosts(input.other_costs),
  };
}

export function sumCklTotals(activities: CklActivityCost[]): CklCostTotals {
  const totals: CklCostTotals = { transport: 0, lodging: 0, activity: 0, other: 0, grand_total: 0 };
  for (const a of activities) {
    totals.transport += a.transport_cost ?? 0;
    totals.lodging += a.lodging_cost ?? 0;
    totals.activity += a.activity_cost ?? 0;
    totals.other += sumOtherCosts(a.other_costs);
    totals.grand_total += a.total;
  }
  return totals;
}

/** True kalau minimal satu nominal biaya sudah diisi (nol juga dihitung terisi). */
export function hasAnyCklCost(activities: CklActivityInput[]): boolean {
  return activities.some(
    (a) =>
      a.transport_cost !== null ||
      a.lodging_cost !== null ||
      a.activity_cost !== null ||
      a.other_costs.some((c) => c.amount !== null),
  );
}
