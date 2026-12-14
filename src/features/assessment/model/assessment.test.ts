import { describe, expect, it } from "vitest";
import {
  biayaEfektif,
  pesertaBisaFeedback,
  toFeedbackPayload,
  type BarisPeserta,
  type PesertaAssessment,
} from "./assessment";

const baris = (biayaAssessment: string): BarisPeserta => ({
  key: biayaAssessment,
  id: "1",
  pegawaiId: "1",
  nik: null,
  nama: "Peserta",
  jabatan: null,
  levelBod: null,
  entityId: null,
  entityNama: null,
  regional: null,
  biayaAssessment,
});

describe("biayaEfektif", () => {
  it("per peserta tanpa nominal: peserta lama memakai biaya tersimpannya", () => {
    expect(
      biayaEfektif([baris("750000"), baris("500000")], {
        jenis: "per_peserta",
        nominal: "",
      }),
    ).toEqual([750_000, 500_000]);
  });

  it("per peserta dengan nominal: semua peserta memakai nominal itu", () => {
    expect(
      biayaEfektif([baris("750000"), baris("")], {
        jenis: "per_peserta",
        nominal: "600000",
      }),
    ).toEqual([600_000, 600_000]);
  });

  it("per kegiatan: dibagi rata, sisa rupiah ke baris teratas", () => {
    const hasil = biayaEfektif([baris(""), baris(""), baris("")], {
      jenis: "per_kegiatan",
      nominal: "100",
    });
    expect(hasil).toEqual([34, 33, 33]);
    expect(hasil.reduce((a, b) => a + b, 0)).toBe(100);
  });
});

const peserta = (id: string, feedbackId: string | null = null): PesertaAssessment => ({
  id,
  pegawaiId: null,
  nik: null,
  nama: `Peserta ${id}`,
  jabatan: null,
  levelBod: null,
  entityId: null,
  entityNama: null,
  regional: null,
  biaya: 0,
  feedback: feedbackId ? { id: feedbackId, tanggal: "2026-04-01", biaya: 0 } : null,
});

describe("feedback", () => {
  const semua = [peserta("1", "10"), peserta("2", "11"), peserta("3")];

  it("pilihan hanya sisa peserta, plus peserta feedback yang sedang diubah", () => {
    expect(pesertaBisaFeedback(semua, null).map((p) => p.id)).toEqual(["3"]);
    expect(pesertaBisaFeedback(semua, "10").map((p) => p.id)).toEqual(["1", "3"]);
  });

  it("payload: per kegiatan dibagi rata, per peserta tanpa nominal memakai biaya tersimpan", () => {
    const form = { tanggal: "2026-04-01", catatan: "  ", pesertaIds: ["3", "1"], jenisBiaya: "per_kegiatan" as const, biayaNominal: "1000001" };
    expect(toFeedbackPayload(form, semua, new Map())).toEqual({
      feedback_date: "2026-04-01",
      notes: null,
      participants: [
        { assessment_participant_id: 1, feedback_cost: 500_001 },
        { assessment_participant_id: 3, feedback_cost: 500_000 },
      ],
    });

    const tersimpan = new Map([["1", 250_000]]);
    expect(
      toFeedbackPayload({ ...form, jenisBiaya: "per_peserta", biayaNominal: "" }, semua, tersimpan).participants,
    ).toEqual([
      { assessment_participant_id: 1, feedback_cost: 250_000 },
      { assessment_participant_id: 3, feedback_cost: 0 },
    ]);
  });
});
