"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileDown, FileUp, RotateCcw, Save, UserX } from "lucide-react";
import FormFieldFile from "@/components/shared/FormFieldFile";
import { Alert, Badge, Button, ButtonLink, Modal, ModalActions, useToast } from "@/components/ui";
import { formatDateRange, formatNumber, formatRupiah } from "@/lib/format";
import { ApiError, type UploadProgress } from "@/lib/http-client";
import type {
  PsdmUploadCommitResource,
  PsdmUploadCostRule,
  PsdmUploadIssue,
  PsdmUploadPreviewResource,
} from "@/types/api/psdm-upload";
import {
  CommitUploadError,
  commitUpload,
  downloadTemplateUpload,
  downloadUploadIssues,
  previewUpload,
} from "../api/uploadLaporan";
import { UploadStages, type UploadStage, type UploadStep } from "./UploadStages";

const COST_RULE_LABEL: Record<PsdmUploadCostRule, string> = {
  per_activity: "Per kegiatan (dibagi rata)",
  per_participant: "Per peserta",
  partial_min: "Terisi sebagian (nilai terkecil)",
};

interface UploadError {
  message: string;
  /** Penjelasan tambahan di bawah judul */
  detail?: string;
  issues: PsdmUploadIssue[];
  /** Gagal karena sistem (jaringan, 5xx, timeout): tampilkan tombol Coba lagi */
  retryable: boolean;
}

interface UploadLaporanPsdmProps {
  /** Kode financing halaman ini, mis. "PSDM-BODBOC"; harus sama dengan kode_financing di file */
  kodeKategori: string;
  /** Nama kategori untuk judul, mis. "Pengembangan BOD & BOC" */
  namaKategori: string;
  /** Dipanggil setelah upload tersimpan, untuk memuat ulang daftar */
  onSaved: () => void;
}

/**
 * Tombol "Unduh template" + "Upload laporan" di halaman kategori PSDM.
 *
 * Alurnya: pilih file -> unggah -> periksa (pratinjau backend, tidak
 * menyimpan) -> Simpan. Tahapnya tampil di `UploadStages`. Simpan dimatikan
 * selama pratinjau masih punya error; backend juga menolak token pratinjau
 * yang punya error.
 */
export function UploadLaporanPsdm({ kodeKategori, namaKategori, onSaved }: UploadLaporanPsdmProps) {
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);
  const [open, setOpen] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState<UploadStage>("idle");
  const [failedStep, setFailedStep] = useState<UploadStep | null>(null);
  const [upload, setUpload] = useState<UploadProgress | null>(null);
  const [preview, setPreview] = useState<PsdmUploadPreviewResource | null>(null);
  const [result, setResult] = useState<PsdmUploadCommitResource | null>(null);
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
      await downloadTemplateUpload(kodeKategori);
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
    // menandai langkah mana yang gagal kalau request putus
    let uploaded = false;

    setStage("uploading");
    setFailedStep(null);
    setUpload(null);
    setPreview(null);
    setError(null);
    try {
      const data = await previewUpload(file, kodeKategori, {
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
      const saved = await commitUpload(preview.upload_token);
      setResult(saved);
      setStage("done");
      const { unregistered, cost_needs_review: costReview } = preview.summary;
      const ringkas = `${formatNumber(saved.created)} laporan baru, ${formatNumber(saved.replaced)} laporan diganti.`;
      if (unregistered > 0 || costReview > 0) {
        // tersimpan, tetapi ada yang perlu ditindaklanjuti
        const catatan = [
          unregistered > 0 && `${formatNumber(unregistered)} peserta belum terdaftar`,
          costReview > 0 && `${formatNumber(costReview)} laporan biaya perlu dicek`,
        ].filter(Boolean);
        toast.warning("Upload selesai dengan catatan", `${ringkas} ${catatan.join(", ")}.`, {
          action:
            unregistered > 0
              ? { label: "Lihat peserta belum terdaftar", href: "/dashboard/peserta-belum-terdaftar" }
              : undefined,
        });
      } else {
        toast.success("Upload laporan tersimpan", ringkas);
      }
      onSaved();
    } catch (err) {
      const status = err instanceof CommitUploadError ? err.status : 0;
      const issues = err instanceof CommitUploadError ? err.issues : [];
      // jaringan putus / 5xx: transaksi mungkin sudah jalan di server, jadi hasilnya tidak pasti
      const unconfirmed = status === 0 || status >= 500;

      setStage("preview");
      setFailedStep("save");
      setError(
        unconfirmed
          ? {
              message: "Penyimpanan tidak terkonfirmasi. Cek daftar laporan sebelum mengulang.",
              // pesan server belum tentu diakhiri titik
              detail: `${(err as Error).message.replace(/[.\s]*$/, ".")} Coba lagi akan memeriksa ulang file; laporan yang ternyata sudah tersimpan akan tampil sebagai "Diganti".`,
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
      await downloadUploadIssues(preview, kodeKategori);
    } catch (err) {
      toast.error("Daftar error gagal diunduh", (err as Error).message);
    } finally {
      setExportingIssues(false);
    }
  }

  // setelah gagal simpan, token pratinjau tidak dipakai lagi: ulangi lewat "Coba lagi" (periksa ulang)
  const canSave = Boolean(preview?.upload_token) && stage === "preview" && failedStep !== "save";
  const saveSummary = preview
    ? `Menyimpan ${formatNumber(preview.summary.reports_new)} laporan baru dan mengganti ${formatNumber(
        preview.summary.reports_replaced,
      )} laporan (${formatNumber(preview.summary.participants)} peserta).`
    : undefined;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" icon={Download} loading={downloading} onClick={handleDownload}>
          Unduh template
        </Button>
        <Button icon={FileUp} onClick={() => setOpen(true)}>
          Upload laporan
        </Button>
      </div>

      <Modal
        open={open}
        onClose={close}
        dismissable={!busy}
        hideCloseButton={busy}
        size="xl"
        title={`Upload Laporan ${namaKategori}`}
        description={`1 baris = 1 peserta. kode_financing setiap baris wajib ${kodeKategori}. Laporan financing ini dengan kode program, tanggal, dan alokasi biaya yang sama di sistem akan diganti isinya.`}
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
                Gunakan template halaman ini supaya kolom, kode financing, dan pilihan kode program sesuai. Data belum disimpan
                sampai Anda menekan Simpan di langkah pratinjau.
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

/** Hasil simpan: jumlah laporan + tautan ke peserta yang perlu didaftarkan. */
function UploadResult({ result, unregistered }: { result: PsdmUploadCommitResource; unregistered: number }) {
  return (
    <Alert tone="success" title="Upload laporan tersimpan">
      <p className="text-sm">
        {formatNumber(result.created)} laporan dibuat, {formatNumber(result.replaced)} diganti
        {unregistered > 0 ? `, ${formatNumber(unregistered)} peserta belum terdaftar` : ""}. Daftar laporan di
        halaman ini sudah dimuat ulang.
      </p>
      {unregistered > 0 && (
        <ButtonLink
          href="/dashboard/peserta-belum-terdaftar"
          size="sm"
          variant="outline"
          icon={UserX}
          className="mt-2"
        >
          Lihat peserta belum terdaftar
        </ButtonLink>
      )}
    </Alert>
  );
}

/** Ringkasan, error & warning per baris, dan daftar laporan hasil pratinjau. */
function UploadPreview({
  preview,
  onDownloadIssues,
  downloadingIssues,
}: {
  preview: PsdmUploadPreviewResource;
  onDownloadIssues: () => void;
  downloadingIssues: boolean;
}) {
  const { summary } = preview;
  const selisih = summary.total_cost_system - summary.total_cost_file;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Laporan baru" value={formatNumber(summary.reports_new)} />
        <Stat label="Laporan diganti" value={formatNumber(summary.reports_replaced)} />
        <Stat label="Peserta" value={formatNumber(summary.participants)} />
        <Stat label="Belum terdaftar" value={formatNumber(summary.unregistered)} tone={summary.unregistered > 0 ? "amber" : undefined} />
        <Stat label="Biaya perlu dicek" value={formatNumber(summary.cost_needs_review)} tone={summary.cost_needs_review > 0 ? "amber" : undefined} />
        <Stat label="Error" value={formatNumber(summary.errors)} tone={summary.errors > 0 ? "rose" : undefined} />
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
        Total biaya di file <span className="font-semibold">{formatRupiah(summary.total_cost_file)}</span>
        {" · "}total setelah aturan biaya <span className="font-semibold">{formatRupiah(summary.total_cost_system)}</span>
        {selisih !== 0 && (
          <span className="text-secondary-700"> (selisih {formatRupiah(selisih)}, lihat laporan bertanda &quot;Biaya perlu dicek&quot;)</span>
        )}
      </div>

      {summary.errors > 0 ? (
        <Alert tone="error" title={`${formatNumber(summary.errors)} error — perbaiki file lalu unggah ulang. Data belum bisa disimpan.`}>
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
          Tidak ada error. Tekan Simpan untuk menyimpan {formatNumber(preview.reports.length)} laporan
          {preview.expires_in_minutes ? ` (pratinjau berlaku ${preview.expires_in_minutes} menit)` : ""}.
        </Alert>
      )}

      {preview.warnings.length > 0 && (
        <Alert tone="warning" title={`${formatNumber(preview.warnings.length)} peringatan (tidak menghalangi penyimpanan)`}>
          <IssueList issues={preview.warnings} />
        </Alert>
      )}

      {preview.reports.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="border-b border-primary-950 bg-primary-900 text-left text-xs font-medium text-white">
              <tr>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Program</th>
                <th className="px-3 py-2">Periode</th>
                <th className="px-3 py-2">Alokasi Biaya</th>
                <th className="px-3 py-2 text-right">Peserta</th>
                <th className="px-3 py-2">Aturan Biaya</th>
                <th className="px-3 py-2 text-right">Biaya File</th>
                <th className="px-3 py-2 text-right">Biaya Sistem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {preview.reports.map((report) => (
                <tr key={report.key} className="align-top">
                  <td className="px-3 py-2">
                    {report.status === "new" ? (
                      <Badge tone="emerald">Baru</Badge>
                    ) : (
                      <div className="space-y-1">
                        <Badge tone="blue">Diganti</Badge>
                        {report.existing && (
                          <p className="whitespace-nowrap text-xs text-slate-500">
                            sebelumnya {formatNumber(report.existing.participants)} peserta ·{" "}
                            {formatRupiah(report.existing.total_cost)}
                          </p>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <p className="font-medium text-slate-800">{report.program_code}</p>
                    <p className="text-xs text-slate-500">{report.program_name}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                    {formatDateRange(report.start_date, report.end_date)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-slate-700">{report.cost_allocation}</td>
                  <td className="px-3 py-2 text-right text-slate-700">
                    {formatNumber(report.participants)}
                    {report.unregistered > 0 && (
                      <p className="whitespace-nowrap text-xs text-secondary-700">
                        {formatNumber(report.unregistered)} belum terdaftar
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <p className="whitespace-nowrap text-slate-700">{COST_RULE_LABEL[report.cost_rule]}</p>
                    {report.cost_needs_review && (
                      <Badge tone="amber" className="mt-1">
                        Biaya perlu dicek
                      </Badge>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-slate-700">
                    {formatRupiah(report.total_cost_file)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-medium tabular-nums text-slate-800">
                    {formatRupiah(report.total_cost_system)}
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
