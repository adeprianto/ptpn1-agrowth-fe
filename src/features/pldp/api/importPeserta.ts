/**
 * Template & impor daftar peserta angkatan PLDP dari Excel.
 *
 * Kolomnya: No SAP (wajib), Nama, Regional, Jabatan, Level BOD. Templatenya
 * dibuat langsung di browser (tanpa route khusus). Saat diunggah, no SAP
 * dicocokkan ke data karyawan lewat API — otomatis dibatasi cakupan akun —
 * dan nama/jabatan diambil dari sana. No SAP yang tidak ditemukan menjadi
 * peserta belum terdaftar memakai isian dari file (nama wajib).
 */
import type { SelectOption } from "@/components/ui";
import { saveBlob } from "@/lib/download-file";
import { getEmployeeList } from "@/features/pegawai/api/pegawai";
import type { Pegawai } from "@/features/pegawai/model/pegawai";
import { getEntityOptions } from "@/features/peserta-belum-terdaftar/api/peserta";
import { LEVEL_BOD_OPTIONS } from "@/features/peserta-belum-terdaftar/model/peserta";
import { participantBelumTerdaftar, participantFromEmployee, type PesertaPldp } from "../model/pldp";

const SHEET = "Peserta PLDP";
/** Jumlah NIK per request ke API, supaya alamat request tidak terlalu panjang. */
const NIK_PER_REQUEST = 100;
/** Baris data yang diberi format & pilihan di template */
const TEMPLATE_ROWS = 500;

const LEVELS = LEVEL_BOD_OPTIONS.map((option) => String(option.value));

type Kolom = "sap" | "nama" | "regional" | "jabatan" | "level";

/** Judul kolom di template; urutannya = urutan kolom A, B, C, ... */
const KOLOM_TEMPLATE: { kolom: Kolom; judul: string; lebar: number }[] = [
  { kolom: "sap", judul: "No SAP*", lebar: 18 },
  { kolom: "nama", judul: "Nama", lebar: 32 },
  { kolom: "regional", judul: "Regional", lebar: 20 },
  { kolom: "jabatan", judul: "Jabatan", lebar: 36 },
  { kolom: "level", judul: "Level BOD", lebar: 14 },
];

/**
 * Judul kolom yang dikenali (huruf kecil, tanpa spasi/tanda baca). "NIK"
 * tetap dikenali supaya template lama berkolom "NIK*" masih bisa dipakai.
 */
const JUDUL_DIKENALI: Record<Kolom, string[]> = {
  sap: ["nosap", "sap", "nik", "nosapnik"],
  nama: ["nama", "name", "namapeserta", "namalengkap"],
  regional: ["regional", "entity", "entitas", "region"],
  jabatan: ["jabatan", "position", "posisi"],
  level: ["levelbod", "level", "bod"],
};

export interface ImportPesertaResult {
  peserta: PesertaPldp[];
  /** Berapa dari `peserta` yang belum ada di data karyawan */
  belumTerdaftar: number;
  /** Baris yang dilewati beserta alasannya */
  dilewati: string[];
  /** Baris yang tetap diambil tetapi ada isian yang dikosongkan */
  catatan: string[];
}

interface BarisPeserta {
  baris: number;
  sap: string;
  nama: string | null;
  regional: string | null;
  jabatan: string | null;
  level: string | null;
}

/** Buat dan unduh file template. */
export async function downloadParticipantTemplate(): Promise<void> {
  // exceljs cukup besar, jadi baru dimuat saat dibutuhkan
  const [{ default: ExcelJS }, entities] = await Promise.all([
    import("exceljs"),
    // pilihan regional hanya bantuan; template tetap jadi kalau gagal dimuat
    getEntityOptions().catch(() => [] as SelectOption[]),
  ]);
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(SHEET);

  sheet.getCell("A1").value = "Template Peserta Angkatan PLDP";
  sheet.getCell("A1").font = { bold: true, size: 14 };
  sheet.getCell("A2").value =
    "Isi satu peserta per baris. No SAP wajib. Peserta yang sudah ada di data karyawan cukup diisi No SAP-nya.";
  sheet.getCell("A3").value =
    "No SAP yang belum ada di data karyawan disimpan sebagai peserta belum terdaftar: Nama wajib diisi, kolom lain boleh kosong dan dilengkapi nanti.";
  for (const cell of ["A2", "A3"]) {
    sheet.getCell(cell).font = { italic: true, color: { argb: "FF64748B" } };
  }

  const header = sheet.getRow(5);
  KOLOM_TEMPLATE.forEach(({ judul, lebar }, index) => {
    header.getCell(index + 1).value = judul;
    sheet.getColumn(index + 1).width = lebar;
  });
  header.font = { bold: true };
  header.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD1FAE5" } };
  });

  const regionalList = entities.map((option) => option.label).join(",");
  for (let r = 6; r < 6 + TEMPLATE_ROWS; r++) {
    // No SAP disimpan sebagai teks supaya nol di depan tidak hilang
    sheet.getCell(`A${r}`).numFmt = "@";
    // Pilihan hanya bantuan: nilai lain tetap boleh diketik / ditempel
    if (regionalList && regionalList.length < 250) {
      sheet.getCell(`C${r}`).dataValidation = {
        type: "list",
        allowBlank: true,
        showErrorMessage: false,
        formulae: [`"${regionalList}"`],
      };
    }
    sheet.getCell(`E${r}`).dataValidation = {
      type: "list",
      allowBlank: true,
      showErrorMessage: false,
      formulae: [`"${LEVELS.join(",")}"`],
    };
  }

  const buffer = await workbook.xlsx.writeBuffer();
  saveBlob(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    "Template-Peserta-PLDP.xlsx",
  );
}

/** Baca peserta dari file lalu cocokkan no SAP-nya ke data karyawan. */
export async function importParticipantsFromExcel(file: File): Promise<ImportPesertaResult> {
  const rows = await readRows(file);
  if (rows.length === 0) {
    throw new Error("Tidak ada No SAP yang diisi di file. Isi kolom No SAP* di bawah judul kolomnya.");
  }

  const semuaSap = [...new Set(rows.map((row) => row.sap))];
  const karyawanPerSap = new Map<string, Pegawai>();
  for (let i = 0; i < semuaSap.length; i += NIK_PER_REQUEST) {
    const niks = semuaSap.slice(i, i + NIK_PER_REQUEST);
    const { rows: karyawan } = await getEmployeeList({ niks, perPage: niks.length });
    for (const pegawai of karyawan) karyawanPerSap.set(pegawai.nik, pegawai);
  }

  const butuhEntity = rows.some((row) => row.regional && !karyawanPerSap.has(row.sap));
  const entities = butuhEntity ? await getEntityOptions() : [];
  const entityPerNama = new Map(entities.map((option) => [kunciRegional(option.label), option]));

  const result: ImportPesertaResult = { peserta: [], belumTerdaftar: 0, dilewati: [], catatan: [] };
  const sudahDipakai = new Set<string>();

  for (const row of rows) {
    if (sudahDipakai.has(row.sap)) {
      result.dilewati.push(`Baris ${row.baris}: No SAP ${row.sap} sudah ada di baris sebelumnya.`);
      continue;
    }

    const pegawai = karyawanPerSap.get(row.sap);
    if (pegawai) {
      sudahDipakai.add(row.sap);
      result.peserta.push(participantFromEmployee(pegawai));
      continue;
    }

    if (!row.nama) {
      result.dilewati.push(
        `Baris ${row.baris}: No SAP ${row.sap} tidak ditemukan di data karyawan (atau di luar cakupan akun) dan Nama kosong.`,
      );
      continue;
    }

    const level = row.level ? normalizeLevel(row.level) : null;
    if (row.level && !level) {
      result.catatan.push(`Baris ${row.baris}: Level BOD "${row.level}" tidak dikenal, dikosongkan.`);
    }

    const entity = row.regional ? entityPerNama.get(kunciRegional(row.regional)) : undefined;
    if (row.regional && !entity) {
      result.catatan.push(`Baris ${row.baris}: Regional "${row.regional}" tidak ditemukan, dikosongkan.`);
    }

    sudahDipakai.add(row.sap);
    result.belumTerdaftar++;
    result.peserta.push(
      participantBelumTerdaftar(
        row.sap,
        {
          nama: row.nama,
          jabatan: row.jabatan,
          levelBod: level,
          entityId: entity ? Number(entity.value) : null,
        },
        entity?.label ?? null,
      ),
    );
  }

  return result;
}

/** Huruf kecil tanpa spasi & tanda baca, untuk mencocokkan judul kolom. */
function kunci(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** "Reg 01", "REGIONAL 1", "regional1" -> "regional1"; "HO" -> "headoffice". */
function kunciRegional(text: string): string {
  const key = kunci(text)
    .replace(/^reg(?!ional)(?=\d)/, "regional")
    .replace(/(\D)0+(\d)/g, "$1$2");

  return key === "ho" || key === "kantorpusat" ? "headoffice" : key;
}

/** "bod 5", "BOD5", "Bod - 5" -> "BOD-5"; null kalau tidak dikenal. */
function normalizeLevel(text: string): string | null {
  const compact = text.toUpperCase().replace(/[\s-]/g, "");
  const level = compact.replace(/^BOD(\d)$/, "BOD-$1");

  return LEVELS.includes(level) ? level : null;
}

/**
 * Ambil baris peserta dari sheet "Peserta PLDP" (atau sheet pertama). Letak
 * tabel dicari lewat judul kolom No SAP, dan kolom lain dikenali dari
 * judulnya, jadi tetap terbaca walau urutan kolom atau baris keterangan
 * di atasnya berubah.
 */
async function readRows(file: File): Promise<BarisPeserta[]> {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();

  try {
    await workbook.xlsx.load(await file.arrayBuffer());
  } catch {
    throw new Error("File tidak dapat dibaca. Pastikan file berformat .xlsx.");
  }

  const sheet = workbook.getWorksheet(SHEET) ?? workbook.worksheets[0];
  if (!sheet) throw new Error("File tidak berisi sheet apa pun.");

  let barisJudul: number | null = null;
  const kolom: Partial<Record<Kolom, number>> = {};

  for (let r = 1; r <= 30 && barisJudul === null; r++) {
    const row = sheet.getRow(r);
    const ditemukan: Partial<Record<Kolom, number>> = {};

    row.eachCell((cell, colNumber) => {
      const judul = kunci(cell.text);
      for (const [nama, alias] of Object.entries(JUDUL_DIKENALI) as [Kolom, string[]][]) {
        if (ditemukan[nama] === undefined && alias.includes(judul)) ditemukan[nama] = colNumber;
      }
    });

    if (ditemukan.sap !== undefined) {
      barisJudul = r;
      Object.assign(kolom, ditemukan);
    }
  }

  if (barisJudul === null || kolom.sap === undefined) {
    throw new Error('Judul kolom "No SAP*" tidak ditemukan. Gunakan file dari tombol Unduh Template.');
  }

  const ambil = (row: ReturnType<typeof sheet.getRow>, nama: Kolom): string | null => {
    const index = kolom[nama];
    if (index === undefined) return null;
    const value = row.getCell(index).text.replace(/\s+/g, " ").trim();
    return value === "" || value === "-" ? null : value;
  };

  const rows: BarisPeserta[] = [];
  for (let r = barisJudul + 1; r <= sheet.rowCount; r++) {
    const row = sheet.getRow(r);
    const sap = ambil(row, "sap");
    if (!sap) continue;

    rows.push({
      baris: r,
      sap,
      nama: ambil(row, "nama"),
      regional: ambil(row, "regional"),
      jabatan: ambil(row, "jabatan"),
      level: ambil(row, "level"),
    });
  }

  return rows;
}
