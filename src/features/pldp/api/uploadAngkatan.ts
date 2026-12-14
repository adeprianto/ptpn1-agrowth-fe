/**
 * Upload angkatan PLDP dari Excel: unduh template -> isi -> pratinjau (tidak
 * menyimpan) -> simpan dengan token pratinjau. Alurnya sama dengan upload
 * laporan PSDM.
 */
import { todayIso } from "@/lib/format";
import { downloadFile } from "@/lib/download-file";
import { ApiError, apiPost, apiPostFormWithProgress, type UploadCallbacks } from "@/lib/http-client";
import type {
  PldpUploadCommitResource,
  PldpUploadIssue,
  PldpUploadPreviewResource,
} from "@/types/api/pldp-upload";

/** GET /api/program-batches/upload/template */
export function downloadTemplateAngkatan(): Promise<void> {
  const tanggal = todayIso().replaceAll("-", "");

  // nama cadangan; nama dari backend tidak terbaca lewat link unduh sementara
  return downloadFile("/api/program-batches/upload/template", `template-upload-pldp-${tanggal}.xlsx`);
}

/** POST /api/program-batches/upload/preview — baca + validasi + kelompokkan per angkatan, tanpa menyimpan */
export async function previewUploadAngkatan(
  file: File,
  /** Entity Pelapor (hanya dipakai backend untuk admin); "" = entity akun */
  entityPelapor: string,
  callbacks?: UploadCallbacks,
): Promise<PldpUploadPreviewResource> {
  const form = new FormData();
  form.append("file", file);
  if (entityPelapor) form.append("entity_id", entityPelapor);

  // pakai XHR supaya progres unggah file terbaca
  const { data } = await apiPostFormWithProgress<PldpUploadPreviewResource>(
    "/api/program-batches/upload/preview",
    form,
    callbacks,
  );

  return data;
}

/** Simpan gagal: pesan + error per baris kalau ada (data berubah sejak pratinjau). */
export class CommitAngkatanError extends Error {
  constructor(
    message: string,
    public status: number,
    public issues: PldpUploadIssue[],
  ) {
    super(message);
    this.name = "CommitAngkatanError";
  }
}

/** POST /api/program-batches/upload/commit — simpan hasil pratinjau dalam satu transaksi */
export async function commitUploadAngkatan(token: string): Promise<PldpUploadCommitResource> {
  try {
    const { data } = await apiPost<PldpUploadCommitResource>("/api/program-batches/upload/commit", {
      upload_token: token,
    });

    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      // backend mengirim `errors` sebagai daftar { row, message }, bukan format validasi Laravel
      const issues = Array.isArray(error.errors) ? (error.errors as unknown as PldpUploadIssue[]) : [];
      throw new CommitAngkatanError(error.message, error.status, issues);
    }
    throw new CommitAngkatanError("Koneksi terputus saat menyimpan.", 0, []);
  }
}
