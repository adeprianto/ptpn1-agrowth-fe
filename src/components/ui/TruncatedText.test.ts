import { describe, expect, it } from "vitest";
import { placeTooltip } from "./TruncatedText";

describe("placeTooltip", () => {
  it("menempel di atas teks, rata kiri", () => {
    expect(placeTooltip({ left: 200, top: 300, bottom: 320 }, 1366)).toEqual({
      left: 200,
      top: 294,
      above: true,
    });
  });

  it("pindah ke bawah kalau ruang di atas sempit", () => {
    expect(placeTooltip({ left: 200, top: 20, bottom: 40 }, 1366)).toEqual({
      left: 200,
      top: 46,
      above: false,
    });
  });

  it("digeser ke kiri supaya tidak keluar tepi kanan layar", () => {
    expect(placeTooltip({ left: 1300, top: 300, bottom: 320 }, 1366).left).toBe(1366 - 8 - 384);
  });

  it("tidak keluar tepi kiri di layar sempit", () => {
    expect(placeTooltip({ left: 2, top: 300, bottom: 320 }, 375).left).toBe(8);
  });
});
