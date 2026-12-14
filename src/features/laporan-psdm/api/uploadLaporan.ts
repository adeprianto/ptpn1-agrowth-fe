/**
 * Upload laporan PSDM dari Excel per kategori pembiayaan: unduh template ->
 * isi -> pratinjau (tidak menyimpan) -> simpan dengan token pratinjau.
 */
import { todayIso } from "@/lib/format";
import { downloadFile, saveBlob } from "@/lib/download-file";
import { ApiError, apiPost, apiPostFormWithProgress, type UploadCallbacks } from "@/lib/http-client";
import type {
  PsdmUploadCommitResource,
  PsdmUploadIssue,
  PsdmUploadPreviewResource,
} from "@/types/api/psdm-upload";

/** GET /api/training-realizations/upload/template — template Excel kategori `kodeKategori` */
export function downloadTemplateUpload(kodeKategori: string): Promise<void> {
  const tanggal = todayIso().replaceAll("-", "");

  return downloadFile(
    `/api/training-realizations/upload/template?rkap_category=${encodeURIComponent(kodeKategori)}`,
    // nama cadangan; nama dari backend tidak terbaca lewat link unduh sementara
    `template-upload-${kodeKategori.toLowerCase()}-${tanggal}.xlsx`,
  );
}

/** POST /api/training-realizations/upload/preview — baca + validasi + kelompokkan, tanpa menyimpan */
export async function previewUpload(
  file: File,
  kodeKategori: string,
  /** Entity Pelapor (hanya dipakai backend untuk admin); "" = entity akun */
  entityPelapor: string,
  callbacks?: UploadCallbacks,
): Promise<PsdmUploadPreviewResource> {
  const form = new FormData();
  form.append("file", file);
  form.append("rkap_category", kodeKategori);
  if (entityPelapor) form.append("entity_id", entityPelapor);

  // pakai XHR supaya progres unggah file terbaca
  const { data } = await apiPostFormWithProgress<PsdmUploadPreviewResource>(
    "/api/training-realizations/upload/preview",
    form,
    callbacks,
  );

  return data;
}

/** Simpan gagal: pesan + error per baris kalau ada (data berubah sejak pratinjau). */
export class CommitUploadError extends Error {
  constructor(
    message: string,
    public status: number,
    public issues: PsdmUploadIssue[],
  ) {
    super(message);
    this.name = "CommitUploadError";
  }
}

/** POST /api/training-realizations/upload/commit — simpan hasil pratinjau dalam satu transaksi */
export async function commitUpload(token: string): Promise<PsdmUploadCommitResource> {
  try {
    const { data } = await apiPost<PsdmUploadCommitResource>("/api/training-realizations/upload/commit", {
      upload_token: token,
    });

    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      // backend mengirim `errors` sebagai daftar { row, message }, bukan format validasi Laravel
      const issues = Array.isArray(error.errors) ? (error.errors as unknown as PsdmUploadIssue[]) : [];
      throw new CommitUploadError(error.message, error.status, issues);
    }
    // fetch gagal total (jaringan putus): status 0, sama seperti ApiError koneksi
    throw new CommitUploadError("Koneksi terputus saat menyimpan.", 0, []);
  }
}

/**
 * Unduh error + peringatan hasil pratinjau sebagai Excel, supaya file bisa
 * diperbaiki baris per baris. Dipakai juga upload angkatan PLDP
 * (`kodeKategori` = "pldp").
 */
export async function downloadUploadIssues(
  preview: Pick<PsdmUploadPreviewResource, "errors" | "warnings">,
  kodeKategori: string,
): Promise<void> {
  // exceljs cukup besar, jadi baru dimuat saat tombol unduh ditekan
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Daftar Error");

  const header = sheet.addRow(["Jenis", "Baris", "Pesan"]);
  header.font = { bold: true };
  header.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2E8F0" } };
  });

  const issues = [
    ...preview.errors.map((issue) => ({ jenis: "Error", ...issue })),
    ...preview.warnings.map((issue) => ({ jenis: "Peringatan", ...issue })),
  ].sort((a, b) => a.row - b.row);

  for (const issue of issues) {
    // baris 0 = isu tingkat file, bukan baris Excel
    sheet.addRow([issue.jenis, issue.row > 0 ? issue.row : "File", issue.message]);
  }

  sheet.getColumn(1).width = 14;
  sheet.getColumn(2).width = 10;
  sheet.getColumn(3).width = 90;
  sheet.views = [{ state: "frozen", ySplit: 1 }];

  const buffer = await workbook.xlsx.writeBuffer();
  const tanggal = todayIso().replaceAll("-", "");

  saveBlob(
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `daftar-error-upload-${kodeKategori.toLowerCase()}-${tanggal}.xlsx`,
  );
}
