"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileDown, FileUp, RotateCcw, Save } from "lucide-react";
import FormFieldFile from "@/components/shared/FormFieldFile";
import { Alert, Badge, Button, Modal, ModalActions, TagChipList, useToast } from "@/components/ui";
import { downloadUploadIssues } from "@/features/laporan-psdm/api/uploadLaporan";
import {
  UploadStages,
  type UploadStage,
  type UploadStep,
} from "@/features/laporan-psdm/components/UploadStages";
import { formatNumber } from "@/lib/format";
import { ApiError, type UploadProgress } from "@/lib/http-client";
import type {
  TrainingUploadCommitResource,
  TrainingUploadIssue,
  TrainingUploadPreviewResource,
  TrainingUploadProgram,
} from "@/types/api/training-upload";
import {
  CommitProgramError,
  commitUploadProgram,
  downloadTemplateProgram,
  previewUploadProgram,
} from "../api/uploadProgram";

interface UploadError {
  message: string;
  /** Penjelasan tambahan di bawah judul */
  detail?: string;
  issues: TrainingUploadIssue[];
  /** Gagal karena sistem (jaringan, 5xx, timeout): tampilkan tombol Coba lagi */
  retryable: boolean;
}

interface UploadProgramPelatihanProps {
  /** Dipanggil setelah upload tersimpan, untuk memuat ulang daftar program */
  onSaved: () => void;
}

/**
 * Tombol "Unduh Template" + "Upload Excel" di halaman Program Pembelajaran.
 *
 * Alurnya sama dengan upload laporan PSDM: pilih file -> unggah -> periksa
 * (pratinjau backend, tidak menyimpan) -> Simpan. 1 baris = 1 program; kode
 * kosong = program baru (kode otomatis), kode diisi = program itu diperbarui.
 */
export function UploadProgramPelatihan({ onSaved }: UploadProgramPelatihanProps) {
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);
  const [open, setOpen] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState<UploadStage>("idle");
  const [failedStep, setFailedStep] = useState<UploadStep | null>(null);
  const [upload, setUpload] = useState<UploadProgress | null>(null);
  const [preview, setPreview] = useState<TrainingUploadPreviewResource | null>(null);
  const [result, setResult] = useState<TrainingUploadCommitResource | null>(null);
  const [error, setError] = useState<UploadError | null>(null);
  const [exportingIssues, setExportingIssues] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const previewing = stage === "uploading" || stage === "checking";
  const saving = stage === "saving";
  const busy = previewing || saving;

  // Muat ulang / tutup tab saat server sedang memeriksa atau menyimpan: minta konfirmasi browser
  useEffect(() => {
    if (stage !== "checking" && stage !== "saving") return;

    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }

    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [stage]);

  async function handleDownload() {
    setDownloading(true);
    try {
      await downloadTemplateProgram();
    } catch (err) {
      toast.error("Template gagal diunduh", (err as Error).message);
    } finally {
      setDownloading(false);
    }
  }

  function reset() {
    setFile(null);
    setStage("idle");
    setFailedStep(null);
    setUpload(null);
    setPreview(null);
    setResult(null);
    setError(null);
  }

  function close() {
    if (busy) return;
    setOpen(false);
    reset();
  }

  /** Batalkan unggah / pemeriksaan; aman karena pratinjau tidak menyimpan apa pun. */
  function cancelPreview() {
    abortRef.current?.abort();
  }

  async function handlePreview() {
    if (!file) return;
    const controller = new AbortController();
    abortRef.current = controller;
    let uploaded = false;

    setStage("uploading");
    setFailedStep(null);
    setUpload(null);
    setPreview(null);
    setError(null);
    try {
      const data = await previewUploadProgram(file, {
        signal: controller.signal,
        onUploadProgress: setUpload,
        onUploadComplete: () => {
          uploaded = true;
          setStage("checking");
        },
      });
      setPreview(data);
      setStage("preview");
    } catch (err) {
      setStage("idle");
      if (err instanceof DOMException && err.name === "AbortError") return;

      const status = err instanceof ApiError ? err.status : 0;
      setFailedStep(uploaded ? "check" : "upload");
      setError({
        message: (err as Error).message,
        issues: [],
        // 4xx (mis. format file salah) tidak akan beres dengan mengulang file yang sama
        retryable: status === 0 || status >= 500,
      });
    } finally {
      abortRef.current = null;
    }
  }

  async function handleSave() {
    if (!preview?.upload_token) return;
    setStage("saving");
    setFailedStep(null);
    setError(null);
    try {
      const saved = await commitUploadProgram(preview.upload_token);
      setResult(saved);
      setStage("done");
      toast.success(
        "Upload program tersimpan",
        `${formatNumber(saved.created)} program baru, ${formatNumber(saved.updated)} program diperbarui.`,
      );
      onSaved();
    } catch (err) {
      const status = err instanceof CommitProgramError ? err.status : 0;
      const issues = err instanceof CommitProgramError ? err.issues : [];
      // jaringan putus / 5xx: transaksi mungkin sudah jalan di server, jadi hasilnya tidak pasti
      const unconfirmed = status === 0 || status >= 500;

      setStage("preview");
      setFailedStep("save");
      setError(
        unconfirmed
          ? {
              message: "Penyimpanan tidak terkonfirmasi. Cek daftar program sebelum mengulang.",
              detail: `${(err as Error).message.replace(/[.\s]*$/, ".")} Program baru yang ternyata sudah tersimpan akan dibuat lagi kalau file yang sama diunggah ulang, jadi cek dulu daftar program.`,
              issues,
              retryable: false,
            }
          : { message: (err as Error).message, issues, retryable: false },
      );
    }
  }

  async function handleDownloadIssues() {
    if (!preview) return;
    setExportingIssues(true);
    try {
      await downloadUploadIssues(preview, "program-pembelajaran");
    } catch (err) {
      toast.error("Daftar error gagal diunduh", (err as Error).message);
    } finally {
      setExportingIssues(false);
    }
  }

  // setelah gagal simpan, token pratinjau tidak dipakai lagi: unggah ulang file
  const canSave = Boolean(preview?.upload_token) && stage === "preview" && failedStep !== "save";
  const saveSummary = preview
    ? `Menyimpan ${formatNumber(preview.summary.programs_new)} program baru dan memperbarui ${formatNumber(
        preview.summary.programs_updated,
      )} program.`
    : undefined;

  return (
    <>
      <Button variant="outline" size="lg" icon={Download} loading={downloading} onClick={handleDownload}>
        Unduh Template
      </Button>
      <Button variant="outline" size="lg" icon={FileUp} onClick={() => setOpen(true)}>
        Upload Excel
      </Button>

      <Modal
        open={open}
        onClose={close}
        dismissable={!busy}
        hideCloseButton={busy}
        size="xl"
        title="Upload Program Pembelajaran"
        description="1 baris = 1 program. Kode program kosong = program baru (kode dibuat otomatis); kode diisi = program itu diperbarui."
        footer={
          <ModalActions>
            {stage === "done" ? (
              <Button onClick={close}>Tutup</Button>
            ) : preview ? (
              <>
                <Button variant="ghost" icon={RotateCcw} onClick={reset} disabled={saving}>
                  Ganti file
                </Button>
                <Button icon={Save} onClick={handleSave} loading={saving} disabled={!canSave}>
                  Simpan
                </Button>
              </>
            ) : (
              <>
                {/* tidak ada Batal saat menyimpan: transaksi sudah berjalan di server */}
                <Button variant="ghost" onClick={previewing ? cancelPreview : close}>
                  Batal
                </Button>
                <Button icon={FileUp} onClick={handlePreview} loading={previewing} disabled={!file}>
                  Lihat pratinjau
                </Button>
              </>
            )}
          </ModalActions>
        }
      >
        <div className="space-y-4">
          <UploadStages
            stage={stage}
            failedStep={failedStep}
            hasDataErrors={(preview?.summary.errors ?? 0) > 0}
            uploadPercent={upload?.percent ?? null}
            bytesLoaded={upload?.loaded ?? 0}
            bytesTotal={upload?.total ?? file?.size ?? 0}
            saveSummary={saveSummary}
            checkingDetail="Membaca baris, mencocokkan kode program, penyelenggara, dan pilihan jenis."
            savingLabel="Menyimpan program…"
          />

          {error && (
            <Alert tone="error" title={error.message}>
              {error.detail && <p className="text-sm">{error.detail}</p>}
              {error.issues.length > 0 && <IssueList issues={error.issues} />}
              {error.retryable && file && (
                <Button size="sm" variant="outline" icon={RotateCcw} onClick={handlePreview} className="mt-2">
                  Coba lagi
                </Button>
              )}
            </Alert>
          )}

          {stage === "done" && result ? (
            <Alert tone="success" title="Upload program tersimpan">
              <p className="text-sm">
                {formatNumber(result.created)} program dibuat
                {result.codes.length > 0 ? ` (${result.codes.join(", ")})` : ""}, {formatNumber(result.updated)}{" "}
                diperbarui
                {result.unchanged > 0 ? `, ${formatNumber(result.unchanged)} tidak berubah` : ""}. Daftar program di
                halaman ini sudah dimuat ulang.
              </p>
            </Alert>
          ) : preview ? (
            <UploadPreview
              preview={preview}
              onDownloadIssues={handleDownloadIssues}
              downloadingIssues={exportingIssues}
            />
          ) : (
            <>
              <Alert tone="info">
                Gunakan template dari tombol Unduh Template supaya kolom dan pilihan penyelenggara, jenis, kompetensi,
                dan bidang sesuai. Untuk memperbarui program, salin barisnya dari sheet &quot;Program Saat Ini&quot;.
                Penyelenggara baru ditambahkan dulu di menu Penyelenggara. Status tidak perlu diisi: program baru
                otomatis Aktif, program lama tetap memakai statusnya. Data belum disimpan sampai Anda menekan Simpan
                di langkah pratinjau.
              </Alert>
              {/* file tidak bisa diganti selama unggah / pemeriksaan berjalan */}
              <fieldset disabled={previewing} className={previewing ? "pointer-events-none opacity-60" : undefined}>
                <FormFieldFile onFileSelect={setFile} extensions={["xlsx", "xls"]} maxSizeMB={10} />
              </fieldset>
            </>
          )}
        </div>
      </Modal>
    </>
  );
}

const STATUS_BADGE: Record<TrainingUploadProgram["status"], { label: string; tone: "emerald" | "blue" | "slate" }> = {
  new: { label: "Baru", tone: "emerald" },
  update: { label: "Diperbarui", tone: "blue" },
  unchanged: { label: "Tidak berubah", tone: "slate" },
};

/** Ringkasan, error & peringatan per baris, dan daftar program hasil pratinjau. */
function UploadPreview({
  preview,
  onDownloadIssues,
  downloadingIssues,
}: {
  preview: TrainingUploadPreviewResource;
  onDownloadIssues: () => void;
  downloadingIssues: boolean;
}) {
  const { summary } = preview;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Program baru" value={formatNumber(summary.programs_new)} />
        <Stat label="Diperbarui" value={formatNumber(summary.programs_updated)} />
        <Stat label="Tidak berubah" value={formatNumber(summary.programs_unchanged)} />
        <Stat label="Error" value={formatNumber(summary.errors)} tone={summary.errors > 0 ? "rose" : undefined} />
      </div>

      {summary.errors > 0 ? (
        <Alert
          tone="error"
          title={`${formatNumber(summary.errors)} error — perbaiki file lalu unggah ulang. Data belum bisa disimpan.`}
        >
          <IssueList issues={preview.errors} />
          <Button
            size="sm"
            variant="outline"
            icon={FileDown}
            loading={downloadingIssues}
            onClick={onDownloadIssues}
            className="mt-2"
          >
            Unduh daftar error (.xlsx)
          </Button>
        </Alert>
      ) : (
        <Alert tone="success">
          Tidak ada error. Tekan Simpan untuk menyimpan {formatNumber(summary.programs_new + summary.programs_updated)}{" "}
          program
          {preview.expires_in_minutes ? ` (pratinjau berlaku ${preview.expires_in_minutes} menit)` : ""}.
        </Alert>
      )}

      {preview.warnings.length > 0 && (
        <Alert
          tone="warning"
          title={`${formatNumber(preview.warnings.length)} peringatan (tidak menghalangi penyimpanan)`}
        >
          <IssueList issues={preview.warnings} />
        </Alert>
      )}

      {preview.programs.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="border-b border-primary-950 bg-primary-900 text-left text-xs font-medium text-white">
              <tr>
                <th className="px-3 py-2">Baris</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Kode</th>
                <th className="px-3 py-2">Program</th>
                <th className="px-3 py-2">Jenis</th>
                <th className="px-3 py-2">Tag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {preview.programs.map((program) => (
                <tr key={program.row} className="align-top">
                  <td className="px-3 py-2 tabular-nums text-slate-500">{program.row}</td>
                  <td className="px-3 py-2">
                    <div className="space-y-1">
                      <Badge tone={STATUS_BADGE[program.status].tone}>{STATUS_BADGE[program.status].label}</Badge>
                      {program.changes.length > 0 && (
                        <p className="text-xs text-slate-500">Ubah: {program.changes.join(", ")}</p>
                      )}
                      {!program.active && <p className="text-xs text-slate-500">Non-aktif</p>}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs text-slate-700">
                    {program.code ?? (
                      <span className="text-slate-500">{program.code_prefix ? `${program.code_prefix}-…` : "otomatis"}</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <p className="font-medium text-slate-800">{program.name}</p>
                    <p className="text-xs text-slate-500">{program.vendor}</p>
                  </td>
                  <td className="px-3 py-2 text-slate-700">
                    <p>{program.hr_development_type}</p>
                    <p className="text-xs text-slate-500">
                      {program.competency_type} · {program.learning_sector}
                    </p>
                  </td>
                  <td className="px-3 py-2">
                    {program.tags.length > 0 ? <TagChipList tags={program.tags} /> : <span className="text-slate-300">-</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "rose" }) {
  const toneClass =
    tone === "rose" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-slate-200 bg-white text-slate-800";

  return (
    <div className={`rounded-lg border px-3 py-2 ${toneClass}`}>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
    </div>
  );
}

/** Daftar isu per baris Excel; dibatasi tingginya supaya modal tidak memanjang. */
function IssueList({ issues }: { issues: TrainingUploadIssue[] }) {
  return (
    <ul className="mt-1 max-h-48 list-disc space-y-0.5 overflow-y-auto pl-5 text-sm">
      {issues.map((issue, index) => (
        <li key={`${issue.row}-${index}`}>
          <span className="font-medium">{issue.row > 0 ? `Baris ${issue.row}` : "File"}:</span> {issue.message}
        </li>
      ))}
    </ul>
  );
}
