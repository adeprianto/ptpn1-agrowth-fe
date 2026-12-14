import { describe, expect, it } from "vitest";
import type {
  RkapBudgetCategory,
  RkapBudgetSheet,
} from "@/types/api/rkap-budget";
import {
  barisAnggaran,
  cellErrorsFrom,
  isRowChanged,
  setCell,
  toPayload,
  type DraftCells,
} from "./anggaran";

const kosong = () => Array.from({ length: 12 }, () => null);

const kategori = (
  id: number,
  januariLpp: number | null,
): RkapBudgetCategory => ({
  id,
  code: `K${id}`,
  name: `Kategori ${id}`,
  group: "PSDM",
  lpp: { months: [januariLpp, ...kosong().slice(1)], total: januariLpp },
  non_lpp: { months: kosong(), total: null },
});

const sheet = {
  year: 2026,
  updated_at: "2026-11-30T10:00:00+07:00",
  entity: { id: 5, type: "REGIONAL", name: "Regional 3" },
  categories: [kategori(1, 100), kategori(2, null)],
} as RkapBudgetSheet;

const [satu, dua] = sheet.categories;

describe("setCell", () => {
  it("mengembalikan sel ke nilai tersimpan menghapus draft-nya", () => {
    const draft = setCell({}, satu, "lpp", 0, "250");
    expect(draft).toEqual({ "lpp:1:0": "250" });
    expect(setCell(draft, satu, "lpp", 0, "100")).toEqual({});
  });
});

describe("toPayload", () => {
  it("hanya mengirim baris yang berubah, lengkap 12 bulan", () => {
    let draft: DraftCells = {};
    draft = setCell(draft, satu, "non_lpp", 2, "0");
    draft = setCell(draft, dua, "lpp", 11, "500");

    const payload = toPayload(sheet, draft);

    expect(payload).toMatchObject({
      year: 2026,
      entity_id: 5,
      updated_at: "2026-11-30T10:00:00+07:00",
    });
    expect(payload.categories).toEqual([
      {
        rkap_category_id: 2,
        type: "LPP",
        months: [...kosong().slice(0, 11), 500],
      },
      {
        rkap_category_id: 1,
        type: "NON_LPP",
        months: [null, null, 0, ...kosong().slice(3)],
      },
    ]);
  });

  it("mengosongkan sel tersimpan mengirim null untuk bulan itu", () => {
    const payload = toPayload(sheet, setCell({}, satu, "lpp", 0, ""));
    expect(payload.categories).toEqual([
      { rkap_category_id: 1, type: "LPP", months: kosong() },
    ]);
  });
});

describe("cellErrorsFrom", () => {
  it("error backend jatuh ke sel dan jenis yang benar", () => {
    let draft: DraftCells = {};
    draft = setCell(draft, satu, "non_lpp", 2, "0");
    draft = setCell(draft, dua, "lpp", 11, "500");
    const payload = toPayload(sheet, draft);

    expect(
      cellErrorsFrom(payload, {
        "categories.1.months.2": ["Nominal harus angka bulat 0 atau lebih."],
        "categories.0.months.11": ["Terlalu besar."],
        year: ["Tahun tidak valid."],
      }),
    ).toEqual({
      "non_lpp:1:2": "Nominal harus angka bulat 0 atau lebih.",
      "lpp:2:11": "Terlalu besar.",
    });
  });
});

describe("tab Gabungan", () => {
  it("menjumlah LPP dan Non-LPP per bulan, termasuk draft; kosong di keduanya tetap kosong", () => {
    const draft = setCell({}, satu, "non_lpp", 0, "50");
    const [baris1, baris2] = barisAnggaran(sheet.categories, "all", draft);

    expect(baris1.values[0]).toBe(150);
    expect(baris1.values[1]).toBeNull();
    expect(baris1.total).toBe(150);
    expect(baris2.total).toBeNull();
    expect(isRowChanged(satu, "all", draft)).toBe(true);
    expect(isRowChanged(satu, "lpp", draft)).toBe(false);
  });
});
