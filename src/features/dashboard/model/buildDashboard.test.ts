import { describe, expect, it } from "vitest";
import type { DashboardData } from "@/types/api/dashboard";
import { buildDashboard } from "./buildDashboard";

const data: DashboardData = {
  year: 2026,
  years: [2026],
  months_elapsed: 12,
  budgets_visible: true,
  entities: [
    { id: 1, code: "HO", name: "Head Office", type: "HEAD_OFFICE" },
    { id: 2, code: "REG01", name: "Regional 1", type: "REGIONAL" },
  ],
  categories: [
    { id: 3, code: "PSDM-IHT", name: "PSDM - IHT dan Public Training", group: "PSDM" },
    { id: 9, code: "ASSESSMENT", name: "Assessment", group: "NON_PSDM" },
  ],
  sectors: { tanaman: "Tanaman" },
  costs: [
    { entity_id: 1, category_id: 3, month: 2, amount: 100 },
    { entity_id: 2, category_id: 9, month: 3, amount: 50 },
  ],
  costs_by_allocation: [{ entity_id: 1, category_id: 3, month: 2, amount: 150 }],
  budgets: [{ entity_id: 1, category_id: 3, month: 1, amount: 400 }],
  targets: [{ entity_id: 2, level: 4, participants: 12, hours_per_person: 10 }],
  hours: [
    { entity_id: 2, level: 4, month: 2, sector: "tanaman", hours: 16 },
    { entity_id: 2, level: 4, month: 3, sector: null, hours: 8 },
    { entity_id: 2, level: null, month: 3, sector: null, hours: 99 },
  ],
  participants: [
    { entity_id: 2, level: 4, month: 2, count: 3 },
    { entity_id: 2, level: 1, month: 5, count: 1 },
  ],
  headcount: [{ entity_id: 2, level: 4, count: 30 }],
};

describe("buildDashboard", () => {
  const model = buildDashboard(data);

  it("memakai kunci HO / nomor regional", () => {
    expect(model.ENTITIES).toEqual(["HO", "1"]);
  });

  it("biaya per entity dan kategori, nama tanpa prefiks ganda", () => {
    expect(model.biayaPerRegional.map((r) => [r.target, r.realisasi])).toEqual([
      [400, 100],
      [0, 50],
    ]);
    expect(model.kategoriKonsolidasi[0].name).toBe("IHT dan Public Training");
    expect(model.developmentCostByEntity.HO[1].realisasi).toBe(100);
    expect(model.ringkasanBiaya.entityTertinggi?.regional).toBe("HO");
    expect(model.biayaPerAlokasi.map((r) => r.realisasi)).toEqual([150, 0]);
  });

  it("peserta, karpim/karpel, dan target per level", () => {
    const reg1 = model.pesertaPerRegional[1];
    expect([reg1.total, reg1.karpim, reg1.karpel]).toEqual([4, 1, 3]);
    expect(reg1.targetPeserta.level4).toBe(12);
    expect(reg1.karyawan.level4).toBe(30);
  });

  it("jam tanpa level tidak masuk tabel level; tanpa bidang jadi Lainnya", () => {
    expect(model.jamPerRegional[1].realisasi).toBe(24);
    expect(model.jamPerRegional[1].target).toBe(120);
    expect(model.jamPerBidang).toEqual([
      { bidang: "Tanaman", target: 0, realisasi: 16 },
      { bidang: "Lainnya", target: 0, realisasi: 8 },
    ]);
  });

  it("tren: target tahunan dibagi 12, jumlah setahun = total", () => {
    const all = model.pesertaTrenPerEntity.ALL;
    expect(all.reduce((sum, p) => sum + p.realisasi, 0)).toBe(4);
    expect(all.reduce((sum, p) => sum + p.target, 0)).toBeCloseTo(12);
  });
});
