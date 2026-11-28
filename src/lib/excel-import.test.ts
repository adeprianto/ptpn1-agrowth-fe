import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { kunciEntity, readExcelTable } from "./excel-import";

const PLDP = {
  sap: ["nosap", "sap", "nik", "nosapnik"],
  nama: ["nama", "name"],
  regional: ["regional", "entity"],
  jabatan: ["jabatan"],
  level: ["levelbod", "level"],
};

/** Workbook dengan satu sheet lain di depan, supaya pemilihan sheet ikut teruji. */
async function workbookFile(sheetName: string, fill: (sheet: ExcelJS.Worksheet) => void): Promise<File> {
  const workbook = new ExcelJS.Workbook();
  workbook.addWorksheet("Lain").getCell("A1").value = "bukan ini";
  fill(workbook.addWorksheet(sheetName));
  return new File([await workbook.xlsx.writeBuffer()], "peserta.xlsx");
}

describe("readExcelTable", () => {
  it("finds the header below notes, in any column order, and tidies cells", async () => {
    const file = await workbookFile("Peserta PLDP", (sheet) => {
      sheet.getCell("A1").value = "Template Peserta";
      sheet.getCell("A2").value = "Isi satu peserta per baris";
      sheet.getRow(5).values = ["Nama", "No SAP*", "Level BOD", "Regional"];
      sheet.getRow(6).values = ["  Budi   Santoso ", "007001", "bod 3", "Reg 02"];
      sheet.getRow(7).values = ["Tanpa SAP"];
      // baris 8 kosong
      sheet.getRow(9).values = ["-", "8001", "-"];
    });

    const rows = await readExcelTable(file, { sheet: "Peserta PLDP", kolom: PLDP, wajib: ["sap"], pesanJudulHilang: "x" });

    expect(rows).toEqual([
      { sap: "007001", nama: "Budi Santoso", regional: "Reg 02", jabatan: null, level: "bod 3", baris: 6 },
      { sap: null, nama: "Tanpa SAP", regional: null, jabatan: null, level: null, baris: 7 },
      { sap: "8001", nama: null, regional: null, jabatan: null, level: null, baris: 9 },
    ]);
  });

  it("needs every required column on the same row to call it the header", async () => {
    const file = await workbookFile("Peserta Assessment", (sheet) => {
      sheet.getRow(2).values = ["NIK"];
      sheet.getRow(4).values = ["NIK SAP", "Nama"];
      sheet.getRow(5).values = ["1", "A"];
    });

    const rows = await readExcelTable(file, {
      sheet: "Peserta Assessment",
      kolom: { nik: ["niksap", "nik"], nama: ["nama"] },
      wajib: ["nik", "nama"],
      pesanJudulHilang: "x",
    });

    expect(rows).toEqual([{ nik: "1", nama: "A", baris: 5 }]);
  });

  it("explains a missing header and an unreadable file", async () => {
    const tanpaJudul = await workbookFile("Peserta PLDP", (sheet) => {
      sheet.getCell("A1").value = "kosong";
    });
    const options = { sheet: "Peserta PLDP", kolom: PLDP, wajib: ["sap" as const], pesanJudulHilang: "judul hilang" };

    await expect(readExcelTable(tanpaJudul, options)).rejects.toThrow("judul hilang");
    await expect(readExcelTable(new File(["bukan excel"], "a.xlsx"), options)).rejects.toThrow("tidak dapat dibaca");
  });
});

describe("kunciEntity", () => {
  it.each([
    ["Reg 02", "regional2"],
    ["REGIONAL 2", "regional2"],
    ["regional2", "regional2"],
    ["HO", "headoffice"],
    ["Kantor Pusat", "headoffice"],
  ])("%j -> %j", (input, expected) => {
    expect(kunciEntity(input)).toBe(expected);
  });
});
