import { describe, expect, it } from "vitest";
import { evenShare } from "./even-share";
import { countDays } from "./holiday-dates";

const shares = (total: number, count: number) =>
  Array.from({ length: count }, (_, index) => evenShare(total, count, index));

describe("evenShare", () => {
  it("gives the leftover rupiah to the first rows", () => {
    expect(shares(100, 3)).toEqual([34, 33, 33]);
    expect(shares(5, 4)).toEqual([2, 1, 1, 1]);
  });

  it("always adds up to the total", () => {
    for (const [total, count] of [[1_000_000, 7], [3_333_333, 9], [1, 3], [0, 5]]) {
      expect(shares(total, count).reduce((sum, value) => sum + value, 0)).toBe(total);
    }
  });

  it("is 0 when nobody shares the cost", () => {
    expect(evenShare(100, 0, 0)).toBe(0);
  });
});

describe("countDays", () => {
  it("counts both ends", () => {
    expect(countDays("2026-03-16", "2026-03-18")).toBe(3);
    expect(countDays("2026-03-16", "2026-03-16")).toBe(1);
    expect(countDays("2026-02-27", "2026-03-02")).toBe(4); // lintas bulan, bukan tahun kabisat
  });

  it("is 0 for an incomplete or reversed range", () => {
    expect(countDays("2026-03-16", null)).toBe(0);
    expect(countDays("", "2026-03-18")).toBe(0);
    expect(countDays("2026-03-18", "2026-03-16")).toBe(0);
  });
});
