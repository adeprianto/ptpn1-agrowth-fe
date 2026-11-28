/**
 * Pembaca tabel peserta dari file Excel yang diunggah user, dipakai impor
 * peserta PLDP dan Assessment. Letak tabel dicari lewat judul kolomnya, jadi
 * tetap terbaca walau urutan kolom atau baris keterangan di atasnya berubah.
 */

/** Huruf kecil tanpa spasi & tanda baca, untuk mencocokkan judul kolom. */
export function kunci(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** "Reg 01", "REGIONAL 1", "regional1" -> "regional1"; "HO" -> "headoffice". */
export function kunciEntity(text: string): string {
  const key = kunci(text)
    .replace(/^reg(?!ional)(?=\d)/, "regional")
    .replace(/(\D)0+(\d)/g, "$1$2");

  return key === "ho" || key === "kantorpusat" ? "headoffice" : key;
}

export type BarisExcel<K extends string> = Record<K, string | null> & {
  /** Nomor baris di Excel, untuk pesan ke user */
  baris: number;
};

interface TabelExcel<K extends string> {
  /** Nama sheet yang dicari dulu; kalau tidak ada dipakai sheet pertama */
  sheet: string;
  /** Judul kolom yang dikenali per kolom, sudah dalam bentuk `kunci()` */
  kolom: Record<K, string[]>;
  /** Baris judul = baris pertama (di 30 baris teratas) yang memuat semua kolom ini */
  wajib: NoInfer<K>[];
  /** Pesan kalau baris judul tidak ditemukan */
  pesanJudulHilang: string;
}

/**
 * Baca semua baris di bawah baris judul. Isian dirapikan (spasi ganda jadi
 * satu, "-" dianggap kosong); baris yang semua kolomnya kosong dilewati.
 */
export async function readExcelTable<K extends string>(
  file: File,
  { sheet: namaSheet, kolom: alias, wajib, pesanJudulHilang }: TabelExcel<K>,
): Promise<BarisExcel<K>[]> {
  // exceljs cukup besar, jadi baru dimuat saat dibutuhkan
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();

  try {
    await workbook.xlsx.load(await file.arrayBuffer());
  } catch {
    throw new Error("File tidak dapat dibaca. Pastikan file berformat .xlsx.");
  }

  const sheet = workbook.getWorksheet(namaSheet) ?? workbook.worksheets[0];
  if (!sheet) throw new Error("File tidak berisi sheet apa pun.");

  const daftarKolom = Object.entries(alias) as [K, string[]][];
  let barisJudul: number | null = null;
  let posisi: Partial<Record<K, number>> = {};

  for (let r = 1; r <= 30 && barisJudul === null; r++) {
    const ditemukan: Partial<Record<K, number>> = {};

    sheet.getRow(r).eachCell((cell, colNumber) => {
      const judul = kunci(cell.text);
      for (const [nama, judulDikenali] of daftarKolom) {
        if (ditemukan[nama] === undefined && judulDikenali.includes(judul)) ditemukan[nama] = colNumber;
      }
    });

    if (wajib.every((nama) => ditemukan[nama] !== undefined)) {
      barisJudul = r;
      posisi = ditemukan;
    }
  }

  if (barisJudul === null) throw new Error(pesanJudulHilang);

  const rows: BarisExcel<K>[] = [];
  for (let r = barisJudul + 1; r <= sheet.rowCount; r++) {
    const row = sheet.getRow(r);
    const isian = {} as Record<K, string | null>;

    for (const [nama] of daftarKolom) {
      const index = posisi[nama];
      const value = index === undefined ? "" : row.getCell(index).text.replace(/\s+/g, " ").trim();
      isian[nama] = value === "" || value === "-" ? null : value;
    }

    if (Object.values(isian).some((value) => value !== null)) rows.push({ ...isian, baris: r });
  }

  return rows;
}
