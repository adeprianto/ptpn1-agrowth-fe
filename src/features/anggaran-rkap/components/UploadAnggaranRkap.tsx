"use client";

import { useEffect, useRef, useState } from "react";
import { FileUp, RotateCcw, Save } from "lucide-react";
import { cn } from "cn";
import FormFieldFile from "@/components/shared/FormFieldFile";
import { Alert, Button, DownloadButton, Modal, ModalActions, useToast } from "@/components/ui";
import { downloadUploadIssues } from "@/features/laporan-psdm/api/uploadLaporan";
import {
  UploadStages,
  type UploadStage,
  type UploadStep,
} from "@/features/laporan-psdm/components/UploadStages";
import { formatNumber, formatRupiah } from "@/lib/format";
import { ApiError, type UploadProgress } from "@/lib/http-client";
import type { PsdmUploadIssue } from "@/types/api/psdm-upload";
import type {
  RkapBudgetEntity,
  RkapBudgetSheet,
  RkapBudgetUploadPreview,
} from "@/types/api/rkap-budget";
import {
  commitUploadAnggaran,
  downloadTemplateAnggaran,
  previewUploadAnggaran,
} from "../api/anggaranApi";

interface UploadError {
  message: string;
  detail?: string;
  /** Gagal karena sistem (jaringan, 5xx, timeout): tampilkan tombol Coba lagi */
  retryable: boolean;
}

interface UploadAnggaranRkapProps {
  tahun: number;
  entity: RkapBudgetEntity;
  /** Alasan tombol dinonaktifkan, mis. masih ada perubahan yang belum disimpan */
  disabledReason?: string;
  /** Lembar terbaru setelah upload tersimpan */
  onSaved: (sheet: RkapBudgetSheet) => void;
}

/**
 * Tombol "Unduh Template" + "Upload Excel" di halaman Anggaran RKAP.
 *
 * Alurnya sama dengan upload laporan PSDM: pilih file -> unggah -> periksa
 * (pratinjau backend, tidak menyimpan) -> Simpan. Template berisi angka yang
 * tersimpan untuk entity + tahun yang dipilih, dan isi file menggantikan
 * seluruh lembar (sel kosong = dikosongkan).
 */
export function UploadAnggaranRkap({
  tahun,
  entity,
  disabledReason,
  onSaved,
}: UploadAnggaranRkapProps) {
  const toast = useToast();
  const [open, setOpen] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState<UploadStage>("idle");
  const [failedStep, setFailedStep] = useState<UploadStep | null>(null);
  const [upload, setUpload] = useState<UploadProgress | null>(null);
  const [preview, setPreview] = useState<RkapBudgetUploadPreview | null>(null);
  const [error, setError] = useState<UploadError | null>(null);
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

  function reset() {
    setFile(null);
    setStage("idle");
    setFailedStep(null);
    setUpload(null);
    setPreview(null);
    setError(null);
  }

  function close() {
    if (busy) return;
    setOpen(false);
    reset();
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
      const data = await previewUploadAnggaran(file, tahun, entity.id, {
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
      // 4xx (mis. template entity lain) tidak akan beres dengan mengulang file yang sama
      setError({ message: (err as Error).message, retryable: status === 0 || status >= 500 });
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
      const sheet = await commitUploadAnggaran(preview.upload_token);
      setStage("done");
      toast.success("Upload anggaran RKAP tersimpan", `${sheet.entity.name} · ${sheet.year}`);
      onSaved(sheet);
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      // jaringan putus / 5xx: transaksi mungkin sudah jalan di server, jadi hasilnya tidak pasti
      const unconfirmed = status === 0 || status >= 500;

      setStage("preview");
      setFailedStep("save");
      setError(
        unconfirmed
          ? {
              message: "Penyimpanan tidak terkonfirmasi.",
              detail: `${(err as Error).message.replace(/[.\s]*$/, ".")} Muat ulang halaman untuk melihat anggaran yang tersimpan sebelum mengunggah lagi.`,
              retryable: false,
            }
          : { message: (err as Error).message, retryable: false },
      );
    }
  }

  // setelah gagal simpan, token pratinjau tidak dipakai lagi: unggah ulang file
  const canSave =
    Boolean(preview?.upload_token) &&
    (preview?.summary.changed_cells ?? 0) > 0 &&
    stage === "preview" &&
    failedStep !== "save";
  const saveSummary = preview
    ? `Menyimpan ${formatNumber(preview.summary.changed_cells)} perubahan sel anggaran ${entity.name} ${tahun}.`
    : undefined;

  return (
    <>
      <div className="flex flex-col items-start gap-1 sm:items-end">
        <div className="flex flex-wrap gap-2">
          <DownloadButton
            size="lg"
            onDownload={() => downloadTemplateAnggaran(tahun, entity.id)}
            errorTitle="Template gagal diunduh"
            disabled={Boolean(disabledReason)}
          >
            Unduh Template (.xlsx)
          </DownloadButton>
          <Button
            variant="outline"
            size="lg"
            icon={FileUp}
            onClick={() => setOpen(true)}
            disabled={Boolean(disabledReason)}
          >
            Upload Excel
          </Button>
        </div>
        {/* alasannya berlaku untuk kedua tombol, jadi ditulis sekali di bawahnya */}
        {disabledReason && <p className="text-xs text-amber-700 sm:text-right">{disabledReason}</p>}
      </div>

      <Modal
        open={open}
        onClose={close}
        dismissable={!busy}
        hideCloseButton={busy}
        size="xl"
        title={`Upload Anggaran RKAP · ${entity.name} · ${tahun}`}
        description="Isi file menggantikan anggaran LPP dan Non-LPP seluruh kategori untuk entity dan tahun ini. Sel yang dikosongkan di file ikut dikosongkan."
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
                  Konfirmasi &amp; Simpan
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" onClick={previewing ? () => abortRef.current?.abort() : close}>
                  Batal
                </Button>
                <Button icon={FileUp} onClick={handlePreview} loading={previewing} disabled={!file}>
                  Periksa file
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
            checkingDetail="Mencocokkan template dengan entity dan tahun, membaca nominal per kategori dan bulan."
            savingLabel="Menyimpan anggaran…"
          />

          {error && (
            <Alert tone="error" title={error.message}>
              {error.detail && <p className="text-sm">{error.detail}</p>}
              {error.retryable && file && (
                <Button size="sm" variant="outline" icon={RotateCcw} onClick={handlePreview} className="mt-2">
                  Coba lagi
                </Button>
              )}
            </Alert>
          )}

          {stage === "done" ? (
            <Alert tone="success" title="Upload anggaran tersimpan">
              Tabel anggaran di halaman ini sudah memakai angka terbaru.
            </Alert>
          ) : preview ? (
            <UploadPreview
              preview={preview}
              onDownloadIssues={() => downloadUploadIssues(preview, "anggaran-rkap")}
            />
          ) : (
            <>
              <Alert tone="info">
                Gunakan template dari tombol Unduh Template untuk {entity.name} tahun {tahun}. Template sudah berisi
                angka yang tersimpan; ubah nominal per bulan di sheet LPP dan Non-LPP, lalu unggah di sini. Data
                belum disimpan sampai Anda menekan Konfirmasi &amp; Simpan di langkah pratinjau.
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

/** Ringkasan, error & peringatan, dan total per kategori sebelum vs sesudah. */
function UploadPreview({
  preview,
  onDownloadIssues,
}: {
  preview: RkapBudgetUploadPreview;
  onDownloadIssues: () => Promise<void>;
}) {
  const { summary } = preview;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Sel terisi" value={`${formatNumber(summary.filled_cells)}/${formatNumber(summary.total_cells)}`} />
        <Stat label="Sel berubah" value={formatNumber(summary.changed_cells)} />
        <Stat label="Dikosongkan" value={formatNumber(summary.cleared_cells)} />
        <Stat label="Error" value={formatNumber(summary.errors)} tone={summary.errors > 0 ? "rose" : undefined} />
      </div>

      {summary.errors > 0 ? (
        <Alert
          tone="error"
          title={`${formatNumber(summary.errors)} error — perbaiki file lalu unggah ulang. Data belum bisa disimpan.`}
        >
          <IssueList issues={preview.errors} />
          <div className="mt-2">
            <DownloadButton size="sm" onDownload={onDownloadIssues} errorTitle="Daftar error gagal diunduh">
              Unduh Daftar Error (.xlsx)
            </DownloadButton>
          </div>
        </Alert>
      ) : summary.changed_cells === 0 ? (
        <Alert tone="info">Isi file sama dengan anggaran yang tersimpan; tidak ada yang perlu disimpan.</Alert>
      ) : (
        <Alert tone="success">
          Tidak ada error. Total setelah disimpan: LPP {formatRupiah(summary.total_lpp)}, Non-LPP{" "}
          {formatRupiah(summary.total_non_lpp)}. Tekan Konfirmasi &amp; Simpan untuk menyimpan{" "}
          {formatNumber(summary.changed_cells)} perubahan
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

      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="border-b border-primary-950 bg-primary-900 text-left text-xs font-medium text-white">
            <tr>
              <th className="px-3 py-2">Kategori RKAP</th>
              <th className="px-3 py-2 text-right">LPP</th>
              <th className="px-3 py-2 text-right">Non-LPP</th>
              <th className="px-3 py-2 text-right">Sel berubah</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {preview.categories.map((category) => (
              <tr key={category.code} className={cn(category.changed_cells > 0 && "bg-secondary-50/60")}>
                <td className="px-3 py-2">
                  <p className="font-medium text-slate-800">{category.name}</p>
                  <p className="font-mono text-xs text-slate-500">{category.code}</p>
                </td>
                <td className="px-3 py-2 text-right">
                  <Perubahan before={category.lpp.before} after={category.lpp.after} />
                </td>
                <td className="px-3 py-2 text-right">
                  <Perubahan before={category.non_lpp.before} after={category.non_lpp.after} />
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-slate-700">
                  {category.changed_cells > 0 ? formatNumber(category.changed_cells) : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Total di file; total tersimpan dicoret di atasnya kalau berbeda. */
function Perubahan({ before, after }: { before: number | null; after: number | null }) {
  return (
    <div className="whitespace-nowrap tabular-nums">
      {before !== null && before !== after && <p className="text-xs text-slate-500 line-through">{formatRupiah(before)}</p>}
      <p className="text-slate-800">{formatRupiah(after)}</p>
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
function IssueList({ issues }: { issues: PsdmUploadIssue[] }) {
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
