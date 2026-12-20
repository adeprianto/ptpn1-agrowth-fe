import ExcelJS from "exceljs";
import { describe, expect, it, vi } from "vitest";
import type { Pegawai } from "@/features/pegawai/model/pegawai";
import { TEMPLATE_PER_KEGIATAN_LABEL } from "../model/laporan";
import { importParticipantsFromExcel } from "./importPeserta";

// Karyawan yang "ditemukan" server; NIK lain dianggap tidak ada / di luar cakupan.
vi.mock("@/features/pegawai/api/pegawai", () => ({
  getEmployeesByNik: async (niks: string[]) =>
    new Map(
      niks
        .filter((nik) => nik.startsWith("100"))
        .map((nik) => [nik, { id: `p-${nik}`, nik, nama: `Pegawai ${nik}`, regional: "Regional 1", penempatanNama: "Unit A", jabatan: null } as Pegawai]),
    ),
}));

type Sel = ExcelJS.CellValue;

/**
 * File seperti template peserta: baris keterangan, judul "NIK*" di kolom A,
 * lalu A = NIK, G = Biaya Pelatihan, H = Transport, I = Per Diem, J = Penginapan.
 */
async function templateFile(rows: { nik: string; biaya?: Sel; transport?: Sel; perDiem?: Sel; penginapan?: Sel }[], biayaPerKegiatan?: number) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Data Peserta");
  sheet.getCell("A1").value = "Template Peserta";
  if (biayaPerKegiatan !== undefined) {
    sheet.getCell("A3").value = TEMPLATE_PER_KEGIATAN_LABEL;
    sheet.getCell("B3").value = biayaPerKegiatan;
  }
  sheet.getCell("A5").value = "NIK*";

  rows.forEach((row, index) => {
    const r = sheet.getRow(6 + index);
    r.getCell("A").value = row.nik;
    r.getCell("G").value = row.biaya ?? null;
    r.getCell("H").value = row.transport ?? null;
    r.getCell("I").value = row.perDiem ?? null;
    r.getCell("J").value = row.penginapan ?? null;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return new File([buffer], "peserta.xlsx");
}

describe("importParticipantsFromExcel", () => {
  it("biaya per peserta: satu nilai biaya, BPD tiap peserta dari kolom H-J (rumus dibaca hasilnya)", async () => {
    const file = await templateFile([
      { nik: "1001", biaya: 1_500_000, transport: 200_000, perDiem: { formula: "150000*2", result: 300_000 }, penginapan: "Rp 450.000" },
      // baris dengan biaya kosong diabaikan saat menentukan biaya pelatihan
      { nik: "1002", transport: 100_000 },
    ]);

    const result = await importParticipantsFromExcel(file);

    expect(result.jenisBiaya).toBe("per_person");
    expect(result.biayaPelatihan).toBe("1500000");
    expect(result.dilewati).toEqual([]);
    expect(result.peserta.map((p) => [p.nik, p.biayaTransport, p.biayaPerDiem, p.biayaPenginapan])).toEqual([
      ["1001", 200_000, 300_000, 450_000],
      ["1002", 100_000, 0, 0],
    ]);
  });

  it("menolak biaya pelatihan yang berbeda antar peserta", async () => {
    const file = await templateFile([
      { nik: "1001", biaya: 1_500_000 },
      { nik: "1002", biaya: 2_000_000 },
    ]);

    await expect(importParticipantsFromExcel(file)).rejects.toThrow(/berbeda-beda/);
  });

  it("melewati NIK yang tidak ditemukan dan NIK ganda, dengan nomor barisnya", async () => {
    const file = await templateFile([{ nik: "1001" }, { nik: "9999" }, { nik: "1001" }]);

    const result = await importParticipantsFromExcel(file);

    expect(result.peserta.map((p) => p.nik)).toEqual(["1001"]);
    expect(result.dilewati).toEqual([
      "Baris 7: NIK 9999 tidak ditemukan atau di luar cakupan akun.",
      "Baris 8: NIK 1001 sudah ada di baris sebelumnya.",
    ]);
  });

  it("template per kegiatan: biaya diambil dari sel di atas tabel, bukan kolom G", async () => {
    const file = await templateFile([{ nik: "1001", biaya: 999 }, { nik: "1002", biaya: 888 }], 3_000_000);

    const result = await importParticipantsFromExcel(file);

    expect(result.jenisBiaya).toBe("per_activity");
    expect(result.biayaPelatihan).toBe("3000000");
  });

  it("biaya negatif dianggap kosong", async () => {
    const file = await templateFile([{ nik: "1001", biaya: -500_000, transport: "-100000" }]);

    const result = await importParticipantsFromExcel(file);

    expect(result.biayaPelatihan).toBeNull();
    expect(result.peserta[0].biayaTransport).toBe(0);
  });
});
