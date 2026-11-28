/**
 * Template & impor peserta assessment dari Excel.
 *
 * Kolomnya: NIK SAP, Nama, Jabatan, Level BOD, Entity.
 * Templatenya dibuat langsung di browser. Saat diunggah, NIK SAP dicocokkan
 * ke data karyawan lewat API; yang ditemukan menjadi peserta terdaftar (nama,
 * jabatan, dst. diambil dari data karyawan). Selain itu menjadi peserta belum
 * terdaftar memakai isian dari file, dan Nama wajib diisi.
 *
 * Biaya tidak ada di file: biaya diisi di bagian Biaya Assessment pada form.
 */
import { saveBlob } from "@/lib/download-file";
import { kunciEntity, readExcelTable } from "@/lib/excel-import";
import { getEmployeesByNik } from "@/features/pegawai/api/pegawai";
import { getEntityOptions, type EntityOption } from "@/features/organisasi/api/entityOptions";
import { barisDariPegawai, barisManual, ISIAN_MANUAL_KOSONG, type BarisPeserta } from "../model/assessment";

const SHEET = "Peserta Assessment";
/** Baris data yang diberi format & pilihan di template */
const TEMPLATE_ROWS = 500;
const HEADER_ROW = 5;

/** Level yang dikenali, sama dengan levelBodLabel: BOD, BOD-1 … BOD-6, BOC. */
const LEVELS: { label: string; value: number }[] = [
  { label: "BOD", value: 0 },
  ...[1, 2, 3, 4, 5, 6].map((level) => ({ label: `BOD-${level}`, value: level })),
  { label: "BOC", value: 7 },
];

type Kolom = "nik" | "nama" | "jabatan" | "level" | "entity";

/** Judul kolom di template; urutannya = urutan kolom A, B, C, ... */
const KOLOM_TEMPLATE: { kolom: Kolom; judul: string; lebar: number }[] = [
  { kolom: "nik", judul: "NIK SAP", lebar: 18 },
  { kolom: "nama", judul: "Nama", lebar: 32 },
  { kolom: "jabatan", judul: "Jabatan", lebar: 36 },
  { kolom: "level", judul: "Level BOD", lebar: 14 },
  { kolom: "entity", judul: "Entity", lebar: 28 },
];

/** Judul kolom yang dikenali (huruf kecil, tanpa spasi/tanda baca). */
const JUDUL_DIKENALI: Record<Kolom, string[]> = {
  nik: ["niksap", "nik", "nosap", "sap"],
  nama: ["nama", "name", "namapeserta", "namalengkap"],
  jabatan: ["jabatan", "position", "posisi"],
  level: ["levelbod", "level", "bod"],
  entity: ["entity", "entitas", "unit", "regional", "penempatan"],
};

export interface ImportPesertaResult {
  peserta: BarisPeserta[];
  /** Berapa dari `peserta` yang belum ada di data karyawan */
  belumTerdaftar: number;
  /** Baris yang dilewati beserta alasannya */
  dilewati: string[];
  /** Baris yang tetap diambil tetapi ada isian yang dikosongkan */
  catatan: string[];
}

/** Buat dan unduh file template. */
export async function downloadParticipantTemplate(): Promise<void> {
  // exceljs cukup besar, jadi baru dimuat saat dibutuhkan
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(SHEET);

  sheet.getCell("A1").value = "Template Peserta Assessment";
  sheet.getCell("A1").font = { bold: true, size: 14 };
  sheet.getCell("A2").value =
    "Isi satu peserta per baris. Peserta yang ada di data karyawan cukup diisi NIK SAP-nya; nama, jabatan, dan entity diambil dari data karyawan.";
  sheet.getCell("A3").value =
    "Peserta yang belum ada di data karyawan: Nama wajib diisi, kolom lain boleh kosong. Biaya assessment diisi di form, bukan di file ini.";
  for (const cell of ["A2", "A3"]) {
    sheet.getCell(cell).font = { italic: true, color: { argb: "FF64748B" } };
  }

  const header = sheet.getRow(HEADER_ROW);
  KOLOM_TEMPLATE.forEach(({ judul, lebar }, index) => {
    header.getCell(index + 1).value = judul;
    sheet.getColumn(index + 1).width = lebar;
  });
  header.font = { bold: true };
  header.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD1FAE5" } };
  });

  for (let r = HEADER_ROW + 1; r <= HEADER_ROW + TEMPLATE_ROWS; r++) {
    // NIK SAP disimpan sebagai teks supaya nol di depan tidak hilang
    sheet.getCell(`A${r}`).numFmt = "@";
    // Pilihan hanya bantuan: nilai lain tetap boleh diketik / ditempel
    sheet.getCell(`D${r}`).dataValidation = {
      type: "list",
      allowBlank: true,
      showErrorMessage: false,
      formulae: [`"${LEVELS.map((level) => level.label).join(",")}"`],
    };
  }

  const buffer = await workbook.xlsx.writeBuffer();
  saveBlob(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    "Template-Peserta-Assessment.xlsx",
  );
}

/** Baca peserta dari file lalu cocokkan NIK SAP-nya ke data karyawan. */
export async function importParticipantsFromExcel(file: File): Promise<ImportPesertaResult> {
  const rows = (
    await readExcelTable(file, {
      sheet: SHEET,
      kolom: JUDUL_DIKENALI,
      wajib: ["nik", "nama"],
      pesanJudulHilang: 'Judul kolom "NIK SAP" dan "Nama" tidak ditemukan. Gunakan file dari tombol Unduh Template.',
    })
  ).filter((row) => row.nik || row.nama);
  if (rows.length === 0) {
    throw new Error("Tidak ada peserta yang diisi di file. Isi NIK SAP atau Nama di bawah judul kolomnya.");
  }

  const karyawanPerNik = await getEmployeesByNik(
    rows.map((row) => row.nik).filter((nik): nik is string => Boolean(nik)),
  );

  const butuhEntity = rows.some((row) => row.entity && !(row.nik && karyawanPerNik.has(row.nik)));
  const entities: EntityOption[] = butuhEntity ? await getEntityOptions() : [];
  const entityPerNama = new Map(entities.map((entity) => [kunciEntity(entity.nama), entity]));

  const result: ImportPesertaResult = { peserta: [], belumTerdaftar: 0, dilewati: [], catatan: [] };
  const nikDipakai = new Set<string>();

  for (const row of rows) {
    if (row.nik && nikDipakai.has(row.nik)) {
      result.dilewati.push(`Baris ${row.baris}: NIK SAP ${row.nik} sudah ada di baris sebelumnya.`);
      continue;
    }

    const pegawai = row.nik ? karyawanPerNik.get(row.nik) : undefined;

    if (pegawai) {
      nikDipakai.add(pegawai.nik);
      result.peserta.push(barisDariPegawai(pegawai));
      continue;
    }

    if (!row.nama) {
      result.dilewati.push(
        row.nik
          ? `Baris ${row.baris}: NIK SAP ${row.nik} tidak ditemukan di data karyawan dan Nama kosong.`
          : `Baris ${row.baris}: Nama kosong.`,
      );
      continue;
    }

    const level = row.level === null ? null : normalizeLevel(row.level);
    if (row.level !== null && level === null) {
      result.catatan.push(`Baris ${row.baris}: Level BOD "${row.level}" tidak dikenal, dikosongkan.`);
    }

    const entity = row.entity ? entityPerNama.get(kunciEntity(row.entity)) : undefined;
    if (row.entity && !entity) {
      result.catatan.push(`Baris ${row.baris}: Entity "${row.entity}" tidak ditemukan, dikosongkan.`);
    }

    if (row.nik) nikDipakai.add(row.nik);
    result.belumTerdaftar++;
    result.peserta.push(
      barisManual({
        ...ISIAN_MANUAL_KOSONG,
        nik: row.nik ?? "",
        nama: row.nama,
        jabatan: row.jabatan ?? "",
        levelBod: level === null ? "" : String(level),
        entityId: entity?.id ?? "",
        entityNama: entity?.nama ?? "",
      }),
    );
  }

  return result;
}

/** "bod 5", "BOD5", "Bod - 5", "5" -> 5; "BOC" -> 7; null kalau tidak dikenal. */
function normalizeLevel(text: string): number | null {
  const compact = text.toUpperCase().replace(/[\s-]/g, "");
  const label = /^\d$/.test(compact) ? `BOD-${compact}` : compact.replace(/^BOD(\d)$/, "BOD-$1");

  return LEVELS.find((level) => level.label === label)?.value ?? null;
}

