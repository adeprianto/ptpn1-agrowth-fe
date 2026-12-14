import { describe, expect, it } from "vitest";
import {
  bandingkan,
  formatPersen,
  formatRupiahRingkas,
  formatSelisih,
  teksPerbandingan,
} from "./perbandingan";

describe("bandingkan", () => {
  it("tahun lalu tidak ada anggaran -> kosong", () => {
    expect(bandingkan(1_000, null)).toEqual({ status: "kosong" });
  });

  it("tahun ini belum diisi -> kosong, bukan turun 100%", () => {
    expect(bandingkan(null, 1_000)).toEqual({ status: "kosong" });
  });

  it("tahun lalu 0, tahun ini terisi -> Baru", () => {
    expect(bandingkan(5_000, 0)).toEqual({ status: "baru", selisih: 5_000 });
  });

  it("keduanya 0 -> 0 / 0%", () => {
    expect(bandingkan(0, 0)).toEqual({
      status: "nilai",
      selisih: 0,
      persen: 0,
      mencolok: false,
    });
  });

  it("naik 12,5% tidak ditandai", () => {
    expect(bandingkan(1_125, 1_000)).toEqual({
      status: "nilai",
      selisih: 125,
      persen: 12.5,
      mencolok: false,
    });
  });

  it("naik atau turun 50% ke atas ditandai", () => {
    expect(bandingkan(1_500, 1_000)).toMatchObject({ mencolok: true });
    expect(bandingkan(500, 1_000)).toMatchObject({
      persen: -50,
      mencolok: true,
    });
    expect(bandingkan(1_499, 1_000)).toMatchObject({ mencolok: false });
  });
});

describe("format", () => {
  it("rupiah ringkas", () => {
    expect(formatRupiahRingkas(30_412_000_000)).toBe("Rp 30,41 M");
    expect(formatRupiahRingkas(627_900_000)).toBe("Rp 627,9 jt");
  });

  it("selisih dan persen", () => {
    expect(formatSelisih(3_790_000)).toBe("▲ 3.790.000");
    expect(formatSelisih(-3_790_000_000, true)).toBe("▼ Rp 3,79 M");
    expect(formatSelisih(0)).toBe("0");
    expect(formatPersen(12.5)).toBe("+12,5%");
    expect(formatPersen(-8)).toBe("−8,0%");
    expect(formatPersen(0)).toBe("0%");
  });

  it("baris kartu", () => {
    expect(teksPerbandingan(34_200_000_000, 30_412_000_000, 2025).teks).toBe(
      "vs 2025 (Rp 30,41 M): ▲ Rp 3,79 M (+12,5%)",
    );
    expect(teksPerbandingan(1, null, 2025).teks).toBe(
      "vs 2025: belum ada anggaran",
    );
  });
});
