/**
 * Upload laporan PSDM dari Excel per kategori pembiayaan: unduh template ->
 * isi -> pratinjau (tidak menyimpan) -> simpan dengan token pratinjau.
 */
import { downloadFile } from "@/lib/download-file";
import { ApiError, apiPost, apiPostForm } from "@/lib/http-client";
import type {
  PsdmUploadCommitResource,
  PsdmUploadIssue,
  PsdmUploadPreviewResource,
} from "@/types/api/psdm-upload";

/** GET /api/training-realizations/upload/template — template Excel kategori `kodeKategori` */
export function downloadTemplateUpload(kodeKategori: string): Promise<void> {
  const tanggal = new Date().toISOString().slice(0, 10).replaceAll("-", "");

  return downloadFile(
    `/api/training-realizations/upload/template?rkap_category=${encodeURIComponent(kodeKategori)}`,
    // nama cadangan; nama dari backend tidak terbaca lewat link unduh sementara
    `template-upload-${kodeKategori.toLowerCase()}-${tanggal}.xlsx`,
  );
}

/** POST /api/training-realizations/upload/preview — baca + validasi + kelompokkan, tanpa menyimpan */
export async function previewUpload(file: File, kodeKategori: string): Promise<PsdmUploadPreviewResource> {
  const form = new FormData();
  form.append("file", file);
  form.append("rkap_category", kodeKategori);

  const { data } = await apiPostForm<PsdmUploadPreviewResource>(
    "/api/training-realizations/upload/preview",
    form,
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
    throw error;
  }
}
