"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileDown, FileUp, RotateCcw, Save, UserX } from "lucide-react";
import FormFieldFile from "@/components/shared/FormFieldFile";
import { Alert, Badge, Button, ButtonLink, Modal, ModalActions, useToast } from "@/components/ui";
import { downloadUploadIssues } from "@/features/laporan-psdm/api/uploadLaporan";
import {
  UploadStages,
  type UploadStage,
  type UploadStep,
} from "@/features/laporan-psdm/components/UploadStages";
import { PESERTA_BELUM_TERDAFTAR_HREF } from "@/features/peserta-belum-terdaftar/model/peserta";
import { formatDateRange, formatNumber, formatRupiah } from "@/lib/format";
import { ApiError, type UploadProgress } from "@/lib/http-client";
import type {
  PldpUploadCommitResource,
  PldpUploadIssue,
  PldpUploadPreviewResource,
} from "@/types/api/pldp-upload";
import {
  CommitAngkatanError,
  commitUploadAngkatan,
  downloadTemplateAngkatan,
  previewUploadAngkatan,
} from "../api/uploadAngkatan";

interface UploadError {
  message: string;
  /** Penjelasan tambahan di bawah judul */
  detail?: string;
  issues: PldpUploadIssue[];
  /** Gagal karena sistem (jaringan, 5xx, timeout): tampilkan tombol Coba lagi */
  retryable: boolean;
}

interface UploadAngkatanPldpProps {
  /** Dipanggil setelah upload tersimpan, untuk memuat ulang daftar & ringkasan */
  onSaved: () => void;
}

/**
 * Tombol "Unduh template" + "Upload Excel" di halaman PLDP.
 *
 * Alurnya sama dengan upload laporan PSDM: pilih file -> unggah -> periksa
 * (pratinjau backend, tidak menyimpan) -> Simpan. 1 baris = 1 peserta;
 * peserta dengan program, nomor angkatan, dan bidang yang sama menjadi satu
 * angkatan. Vendor dan jam/hari tiap tahap boleh dikosongkan.
 */
export function UploadAngkatanPldp({ onSaved }: UploadAngkatanPldpProps) {
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);
  const [open, setOpen] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState<UploadStage>("idle");
  const [failedStep, setFailedStep] = useState<UploadStep | null>(null);
  const [upload, setUpload] = useState<UploadProgress | null>(null);
  const [preview, setPreview] = useState<PldpUploadPreviewResource | null>(null);
  const [result, setResult] = useState<PldpUploadCommitResource | null>(null);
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
      await downloadTemplateAngkatan();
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
      const data = await previewUploadAngkatan(file, {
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
      const saved = await commitUploadAngkatan(preview.upload_token);
      setResult(saved);
      setStage("done");
      const ringkas = `${formatNumber(saved.created)} angkatan baru, ${formatNumber(saved.replaced)} angkatan diganti.`;
      const { unregistered } = preview.summary;
      if (unregistered > 0) {
        toast.warning(
          "Upload selesai dengan catatan",
          `${ringkas} ${formatNumber(unregistered)} peserta belum terdaftar.`,
          { action: { label: "Lihat peserta belum terdaftar", href: PESERTA_BELUM_TERDAFTAR_HREF } },
        );
      } else {
        toast.success("Upload angkatan tersimpan", ringkas);
      }
      onSaved();
    } catch (err) {
      const status = err instanceof CommitAngkatanError ? err.status : 0;
      const issues = err instanceof CommitAngkatanError ? err.issues : [];
      // jaringan putus / 5xx: transaksi mungkin sudah jalan di server, jadi hasilnya tidak pasti
      const unconfirmed = status === 0 || status >= 500;

      setStage("preview");
      setFailedStep("save");
      setError(
        unconfirmed
          ? {
              message: "Penyimpanan tidak terkonfirmasi. Cek daftar angkatan sebelum mengulang.",
              detail: `${(err as Error).message.replace(/[.\s]*$/, ".")} Coba lagi akan memeriksa ulang file; angkatan yang ternyata sudah tersimpan akan tampil sebagai "Diganti".`,
              issues,
              retryable: true,
            }
          : { message: (err as Error).message, issues, retryable: false },
      );
    }
  }

  async function handleDownloadIssues() {
    if (!preview) return;
    setExportingIssues(true);
    try {
      await downloadUploadIssues(preview, "pldp");
    } catch (err) {
      toast.error("Daftar error gagal diunduh", (err as Error).message);
    } finally {
      setExportingIssues(false);
    }
  }

  // setelah gagal simpan, token pratinjau tidak dipakai lagi: ulangi lewat "Coba lagi" (periksa ulang)
  const canSave = Boolean(preview?.upload_token) && stage === "preview" && failedStep !== "save";
  const saveSummary = preview
    ? `Menyimpan ${formatNumber(preview.summary.batches_new)} angkatan baru dan mengganti ${formatNumber(
        preview.summary.batches_replaced,
      )} angkatan (${formatNumber(preview.summary.participants)} peserta).`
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
        title="Upload Angkatan PLDP"
        description="1 baris = 1 peserta. Angkatan dengan program, nomor angkatan, dan bidang yang sama di sistem akan diganti isinya."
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
            checkingDetail="Membaca baris, mencocokkan program, vendor, dan peserta, lalu mengelompokkan per angkatan."
            savingLabel="Menyimpan angkatan…"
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

          {stage === "done" && result && preview ? (
            <UploadResult result={result} unregistered={preview.summary.unregistered} />
          ) : preview ? (
            <UploadPreview
              preview={preview}
              onDownloadIssues={handleDownloadIssues}
              downloadingIssues={exportingIssues}
            />
          ) : (
            <>
              <Alert tone="info">
                Gunakan template dari tombol Unduh Template supaya kolom dan pilihan program, bidang, vendor, dan
                regional sesuai. Vendor dan jam/hari tiap tahap boleh dikosongkan. Data belum disimpan sampai Anda
                menekan Simpan di langkah pratinjau.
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

/** Hasil simpan: jumlah angkatan + tautan ke peserta yang perlu didaftarkan. */
function UploadResult({ result, unregistered }: { result: PldpUploadCommitResource; unregistered: number }) {
  return (
    <Alert tone="success" title="Upload angkatan tersimpan">
      <p className="text-sm">
        {formatNumber(result.created)} angkatan dibuat, {formatNumber(result.replaced)} diganti
        {unregistered > 0 ? `, ${formatNumber(unregistered)} peserta belum terdaftar` : ""}. Daftar angkatan di
        halaman ini sudah dimuat ulang.
      </p>
      {unregistered > 0 && (
        <ButtonLink href={PESERTA_BELUM_TERDAFTAR_HREF} size="sm" variant="outline" icon={UserX} className="mt-2">
          Lihat peserta belum terdaftar
        </ButtonLink>
      )}
    </Alert>
  );
}

/** Ringkasan, error & peringatan per baris, dan daftar angkatan hasil pratinjau. */
function UploadPreview({
  preview,
  onDownloadIssues,
  downloadingIssues,
}: {
  preview: PldpUploadPreviewResource;
  onDownloadIssues: () => void;
  downloadingIssues: boolean;
}) {
  const { summary } = preview;
  const jamKosong = preview.batches.filter((batch) => batch.hours_missing).length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Angkatan baru" value={formatNumber(summary.batches_new)} />
        <Stat label="Angkatan diganti" value={formatNumber(summary.batches_replaced)} />
        <Stat label="Peserta" value={formatNumber(summary.participants)} />
        <Stat
          label="Belum terdaftar"
          value={formatNumber(summary.unregistered)}
          tone={summary.unregistered > 0 ? "amber" : undefined}
        />
        <Stat label="Total biaya" value={formatRupiah(summary.total_cost)} />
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
          Tidak ada error. Tekan Simpan untuk menyimpan {formatNumber(preview.batches.length)} angkatan
          {preview.expires_in_minutes ? ` (pratinjau berlaku ${preview.expires_in_minutes} menit)` : ""}.
        </Alert>
      )}

      {jamKosong > 0 && summary.errors === 0 && (
        <Alert tone="info">
          {formatNumber(jamKosong)} angkatan belum lengkap jam/harinya, jadi total jam pesertanya belum terhitung.
          Jam bisa dilengkapi nanti lewat form ubah angkatan.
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

      {preview.batches.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="border-b border-primary-950 bg-primary-900 text-left text-xs font-medium text-white">
              <tr>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Angkatan</th>
                <th className="px-3 py-2">Periode</th>
                <th className="px-3 py-2">Penyelenggara</th>
                <th className="px-3 py-2 text-right">Peserta</th>
                <th className="px-3 py-2 text-right">Total Biaya</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {preview.batches.map((batch) => (
                <tr key={batch.key} className="align-top">
                  <td className="px-3 py-2">
                    {batch.status === "new" ? (
                      <Badge tone="emerald">Baru</Badge>
                    ) : (
                      <div className="space-y-1">
                        <Badge tone="blue">Diganti</Badge>
                        {batch.existing && (
                          <p className="whitespace-nowrap text-xs text-slate-500">
                            sebelumnya {formatNumber(batch.existing.participants)} peserta ·{" "}
                            {formatRupiah(batch.existing.total_cost)}
                          </p>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <p className="font-medium text-slate-800">
                      {batch.program_code} · Angkatan {batch.batch_number}
                    </p>
                    <p className="text-xs text-slate-500">
                      {[batch.sector_label, batch.location].filter(Boolean).join(" · ") || "-"}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                    {formatDateRange(batch.start_date, batch.end_date)}
                    {batch.hours_missing && (
                      <Badge tone="amber" className="mt-1 block w-fit">
                        Jam belum diisi
                      </Badge>
                    )}
                  </td>
                  <td className="px-3 py-2 text-slate-700">{batch.vendor ?? "-"}</td>
                  <td className="px-3 py-2 text-right text-slate-700">
                    {formatNumber(batch.participants)}
                    {batch.unregistered > 0 && (
                      <p className="whitespace-nowrap text-xs text-secondary-700">
                        {formatNumber(batch.unregistered)} belum terdaftar
                      </p>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-medium tabular-nums text-slate-800">
                    {batch.cost_amount === null && batch.service_fee === null ? "-" : formatRupiah(batch.total_cost)}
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

function Stat({ label, value, tone }: { label: string; value: string; tone?: "amber" | "rose" }) {
  const toneClass =
    tone === "rose"
      ? "border-rose-200 bg-rose-50 text-rose-700"
      : tone === "amber"
        ? "border-secondary-200 bg-secondary-50 text-secondary-700"
        : "border-slate-200 bg-white text-slate-800";

  return (
    <div className={`rounded-lg border px-3 py-2 ${toneClass}`}>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
    </div>
  );
}

/** Daftar isu per baris Excel; dibatasi tingginya supaya modal tidak memanjang. */
function IssueList({ issues }: { issues: PldpUploadIssue[] }) {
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
