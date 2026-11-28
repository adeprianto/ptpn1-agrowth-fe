import { describe, expect, it } from "vitest";
import type { TrainingRealizationDetailResource, TrainingRealizationResource } from "@/types/api/training-realization";
import {
  participantFromEmployee,
  toTrainingRealizationFormValues,
  toTrainingRealizationPayload,
  type LaporanFormValues,
} from "./laporan";

function detail(employeeId: number, experiental: number, social: number, formal: number): TrainingRealizationDetailResource {
  return {
    id: employeeId,
    employee_id: employeeId,
    employee: { id: employeeId, nik: `70${employeeId}`, name: `Pegawai ${employeeId}`, jabatan: null, entity: null },
    experiental_learning_hours: experiental,
    social_learning_hours: social,
    formal_learning_hours: formal,
    duration_learning_hours: experiental + social + formal,
    learning_cost: 1_000_000,
    transport_cost: 0,
    perdiem_cost: 0,
    accomodation_cost: 0,
    travel_expense_cost: 0,
    total_cost: 1_000_000,
  };
}

/** Laporan 3 hari hasil upload: jam total dari file, tidak habis dibagi 3 dan berbeda per peserta. */
const uploaded = {
  id: 1,
  training_id: 5,
  learning_method: "offline",
  learning_city: "Medan",
  learning_location: null,
  start_date: "2026-03-16",
  end_date: "2026-03-18",
  holiday_dates: [],
  duration_days: 3,
  learning_cost_type: "per_person",
  cost_allocation_entity_id: 2,
  details: [detail(11, 10, 4, 10), detail(12, 6, 2, 5)],
} as unknown as TrainingRealizationResource;

const hoursOf = (form: LaporanFormValues) =>
  toTrainingRealizationPayload("5", form).details.map((d) => [
    d.experiental_learning_hours,
    d.social_learning_hours,
    d.formal_learning_hours,
  ]);

describe("toTrainingRealizationPayload hours", () => {
  it("keeps every participant's stored hours when only other fields change", () => {
    const form = { ...toTrainingRealizationFormValues(uploaded), kota: "Pematangsiantar" };

    expect(hoursOf(form)).toEqual([
      [10, 4, 10],
      [6, 2, 5],
    ]);
  });

  it("recalculates from the form once the hours per day change", () => {
    const form = { ...toTrainingRealizationFormValues(uploaded), jamFormal: "4" };

    // 3 hari efektif; jam/hari lain tetap hasil pembulatan dari peserta pertama (10/3 -> 3, 4/3 -> 1)
    expect(hoursOf(form)).toEqual([
      [9, 3, 12],
      [9, 3, 12],
    ]);
  });

  it("recalculates when the dates change", () => {
    const form = { ...toTrainingRealizationFormValues(uploaded), tanggalAkhir: "2026-03-19" };

    expect(hoursOf(form)[0]).toEqual([12, 4, 12]);
  });

  it("gives a newly added participant the hours from the form", () => {
    const loaded = toTrainingRealizationFormValues(uploaded);
    const baru = participantFromEmployee({ id: "13", nik: "7013", nama: "Baru", regional: "-", penempatanNama: "-", jabatan: null } as never);
    const form = { ...loaded, peserta: [...loaded.peserta, baru] };

    expect(hoursOf(form)).toEqual([
      [10, 4, 10],
      [6, 2, 5],
      [9, 3, 9],
    ]);
  });
});
