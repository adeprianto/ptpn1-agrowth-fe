/**
 * Upload Program Pembelajaran dari Excel: unduh template -> isi -> pratinjau
 * (tidak menyimpan) -> simpan dengan token pratinjau. Alurnya sama dengan
 * upload laporan PSDM dan angkatan PLDP.
 */
import { todayIso } from "@/lib/format";
import { downloadFile } from "@/lib/download-file";
import { ApiError, apiPost, apiPostFormWithProgress, type UploadCallbacks } from "@/lib/http-client";
import type {
  TrainingUploadCommitResource,
  TrainingUploadIssue,
  TrainingUploadPreviewResource,
} from "@/types/api/training-upload";

/** GET /api/trainings/upload/template */
export function downloadTemplateProgram(): Promise<void> {
  const tanggal = todayIso().replaceAll("-", "");

  // nama cadangan; nama dari backend tidak terbaca lewat link unduh sementara
  return downloadFile("/api/trainings/upload/template", `template-upload-program-pembelajaran-${tanggal}.xlsx`);
}

/** POST /api/trainings/upload/preview — baca + validasi, tanpa menyimpan */
export async function previewUploadProgram(
  file: File,
  callbacks?: UploadCallbacks,
): Promise<TrainingUploadPreviewResource> {
  const form = new FormData();
  form.append("file", file);

  // pakai XHR supaya progres unggah file terbaca
  const { data } = await apiPostFormWithProgress<TrainingUploadPreviewResource>(
    "/api/trainings/upload/preview",
    form,
    callbacks,
  );

  return data;
}

/** Simpan gagal: pesan + error per baris kalau ada (data berubah sejak pratinjau). */
export class CommitProgramError extends Error {
  constructor(
    message: string,
    public status: number,
    public issues: TrainingUploadIssue[],
  ) {
    super(message);
    this.name = "CommitProgramError";
  }
}

/** POST /api/trainings/upload/commit — simpan hasil pratinjau dalam satu transaksi */
export async function commitUploadProgram(token: string): Promise<TrainingUploadCommitResource> {
  try {
    const { data } = await apiPost<TrainingUploadCommitResource>("/api/trainings/upload/commit", {
      upload_token: token,
    });

    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      // backend mengirim `errors` sebagai daftar { row, message }, bukan format validasi Laravel
      const issues = Array.isArray(error.errors) ? (error.errors as unknown as TrainingUploadIssue[]) : [];
      throw new CommitProgramError(error.message, error.status, issues);
    }
    throw new CommitProgramError("Koneksi terputus saat menyimpan.", 0, []);
  }
}
