/**
 * Template & impor daftar peserta angkatan PLDP dari Excel.
 *
 * Templatenya cukup satu kolom NIK, jadi dibuat langsung di browser (tanpa
 * route khusus). Saat diunggah, NIK dicocokkan ke data karyawan lewat API —
 * otomatis dibatasi cakupan akun — dan nama/jabatan diambil dari sana.
 */
import { saveBlob } from "@/lib/download-file";
import { getEmployeeList } from "@/features/pegawai/api/pegawai";
import type { Pegawai } from "@/features/pegawai/model/pegawai";
import { participantFromEmployee, type PesertaPldp } from "../model/pldp";

const SHEET = "Peserta PLDP";
const HEADER = "NIK*";
/** Jumlah NIK per request ke API, supaya alamat request tidak terlalu panjang. */
const NIK_PER_REQUEST = 100;

export interface ImportPesertaResult {
  peserta: PesertaPldp[];
  /** Baris yang dilewati beserta alasannya */
  dilewati: string[];
}

/** Buat dan unduh file template berisi satu kolom NIK. */
export async function downloadParticipantTemplate(): Promise<void> {
  // exceljs cukup besar, jadi baru dimuat saat dibutuhkan
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(SHEET);

  sheet.getCell("A1").value = "Template Peserta Angkatan PLDP";
  sheet.getCell("A1").font = { bold: true, size: 14 };
  sheet.getCell("A2").value = "Isi satu NIK karyawan per baris di bawah judul kolom NIK*.";
  sheet.getCell("A2").font = { italic: true, color: { argb: "FF64748B" } };

  const header = sheet.getRow(4);
  header.getCell(1).value = HEADER;
  header.getCell(2).value = "Keterangan (tidak dibaca)";
  header.font = { bold: true };
  header.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD1FAE5" } };
  });
  sheet.getColumn(1).width = 24;
  sheet.getColumn(2).width = 40;
  // NIK disimpan sebagai teks supaya nol di depan tidak hilang
  for (let r = 5; r <= 504; r++) sheet.getCell(`A${r}`).numFmt = "@";

  const buffer = await workbook.xlsx.writeBuffer();
  saveBlob(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    "Template-Peserta-PLDP.xlsx",
  );
}

/** Baca NIK dari file lalu cocokkan ke data karyawan. */
export async function importParticipantsFromExcel(file: File): Promise<ImportPesertaResult> {
  const rows = await readNikRows(file);
  if (rows.length === 0) {
    throw new Error(`Tidak ada NIK yang diisi di file. Isi kolom ${HEADER} di bawah judul kolomnya.`);
  }

  const semuaNik = [...new Set(rows.map((row) => row.nik))];
  const karyawanPerNik = new Map<string, Pegawai>();
  for (let i = 0; i < semuaNik.length; i += NIK_PER_REQUEST) {
    const niks = semuaNik.slice(i, i + NIK_PER_REQUEST);
    const { rows: karyawan } = await getEmployeeList({ niks, perPage: niks.length });
    for (const pegawai of karyawan) karyawanPerNik.set(pegawai.nik, pegawai);
  }

  const peserta: PesertaPldp[] = [];
  const dilewati: string[] = [];
  const sudahDipakai = new Set<string>();

  for (const row of rows) {
    const pegawai = karyawanPerNik.get(row.nik);

    if (!pegawai) {
      dilewati.push(`Baris ${row.baris}: NIK ${row.nik} tidak ditemukan atau di luar cakupan akun.`);
      continue;
    }
    if (sudahDipakai.has(row.nik)) {
      dilewati.push(`Baris ${row.baris}: NIK ${row.nik} sudah ada di baris sebelumnya.`);
      continue;
    }

    sudahDipakai.add(row.nik);
    peserta.push(participantFromEmployee(pegawai));
  }

  return { peserta, dilewati };
}

/**
 * Ambil NIK dari sheet pertama. Letak tabel dicari lewat judul kolom "NIK*"
 * di kolom A, jadi tetap terbaca walau baris keterangan di atasnya berubah.
 */
async function readNikRows(file: File): Promise<{ baris: number; nik: string }[]> {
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
  for (let r = 1; r <= 30; r++) {
    if (sheet.getRow(r).getCell("A").text.trim() === HEADER) {
      barisJudul = r;
      break;
    }
  }
  if (barisJudul === null) {
    throw new Error(`Judul kolom "${HEADER}" tidak ditemukan. Gunakan file dari tombol Unduh Template.`);
  }

  const rows: { baris: number; nik: string }[] = [];
  for (let r = barisJudul + 1; r <= sheet.rowCount; r++) {
    const nik = sheet.getRow(r).getCell("A").text.trim();
    if (nik) rows.push({ baris: r, nik });
  }

  return rows;
}
