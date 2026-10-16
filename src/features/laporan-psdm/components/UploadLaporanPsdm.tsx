"use client";

import { useState } from "react";
import { Download, FileUp, RotateCcw, Save } from "lucide-react";
import FormFieldFile from "@/components/shared/FormFieldFile";
import { Alert, Badge, Button, Modal, ModalActions, useToast } from "@/components/ui";
import { formatDateRange, formatNumber, formatRupiah } from "@/lib/format";
import type {
  PsdmUploadCostRule,
  PsdmUploadIssue,
  PsdmUploadPreviewResource,
} from "@/types/api/psdm-upload";
import {
  CommitUploadError,
  commitUpload,
  downloadTemplateUpload,
  previewUpload,
} from "../api/uploadLaporan";

const COST_RULE_LABEL: Record<PsdmUploadCostRule, string> = {
  per_activity: "Per kegiatan (dibagi rata)",
  per_participant: "Per peserta",
  partial_min: "Terisi sebagian (nilai terkecil)",
};

interface UploadLaporanPsdmProps {
  /** Kode kategori pembiayaan halaman ini, mis. "PSDM-BODBOC" */
  kodeKategori: string;
  /** Nama kategori untuk judul, mis. "Pengembangan BOD & BOC" */
  namaKategori: string;
  /** Dipanggil setelah upload tersimpan, untuk memuat ulang daftar */
  onSaved: () => void;
}

/**
 * Tombol "Unduh template" + "Upload laporan" di halaman kategori PSDM.
 *
 * Alurnya: pilih file -> pratinjau dari backend (tidak menyimpan) -> Simpan.
 * Simpan dimatikan selama pratinjau masih punya error; backend juga menolak
 * token pratinjau yang punya error.
 */
export function UploadLaporanPsdm({ kodeKategori, namaKategori, onSaved }: UploadLaporanPsdmProps) {
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);
  const [open, setOpen] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [preview, setPreview] = useState<PsdmUploadPreviewResource | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<{ message: string; issues: PsdmUploadIssue[] } | null>(null);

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
    setPreview(null);
    setError(null);
  }

  function close() {
    if (saving) return;
    setOpen(false);
    reset();
  }

  async function handlePreview() {
    if (!file) return;
    setPreviewing(true);
    setError(null);
    try {
      setPreview(await previewUpload(file, kodeKategori));
    } catch (err) {
      setError({ message: (err as Error).message, issues: [] });
    } finally {
      setPreviewing(false);
    }
  }

  async function handleSave() {
    if (!preview?.upload_token) return;
    setSaving(true);
    setError(null);
    try {
      const result = await commitUpload(preview.upload_token);
      toast.success(
        "Upload laporan tersimpan",
        `${formatNumber(result.created)} laporan baru, ${formatNumber(result.replaced)} laporan diganti.`,
      );
      setOpen(false);
      reset();
      onSaved();
    } catch (err) {
      const issues = err instanceof CommitUploadError ? err.issues : [];
      setError({ message: (err as Error).message, issues });
    } finally {
      setSaving(false);
    }
  }

  const canSave = Boolean(preview?.upload_token) && !saving;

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
        dismissable={!saving}
        size="xl"
        title={`Upload Laporan ${namaKategori}`}
        description="1 baris = 1 peserta. Laporan dengan kode program, tanggal, dan alokasi biaya yang sama di sistem akan diganti isinya."
        footer={
          <ModalActions>
            {preview ? (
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
                <Button variant="ghost" onClick={close}>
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
          {error && (
            <Alert tone="error" title={error.message}>
              {error.issues.length > 0 && <IssueList issues={error.issues} />}
            </Alert>
          )}

          {preview ? (
            <UploadPreview preview={preview} />
          ) : (
            <>
              <Alert tone="info">
                Gunakan template kategori ini supaya kolom dan pilihan kode program sesuai. Data belum disimpan
                sampai Anda menekan Simpan di langkah pratinjau.
              </Alert>
              <FormFieldFile onFileSelect={setFile} extensions={["xlsx", "xls"]} maxSizeMB={10} />
            </>
          )}
        </div>
      </Modal>
    </>
  );
}

/** Ringkasan, error & warning per baris, dan daftar laporan hasil pratinjau. */
function UploadPreview({ preview }: { preview: PsdmUploadPreviewResource }) {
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
          <span className="text-amber-700"> (selisih {formatRupiah(selisih)}, lihat laporan bertanda &quot;Biaya perlu dicek&quot;)</span>
        )}
      </div>

      {summary.errors > 0 ? (
        <Alert tone="error" title={`${formatNumber(summary.errors)} error — perbaiki file lalu unggah ulang. Data belum bisa disimpan.`}>
          <IssueList issues={preview.errors} />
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
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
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
                      <p className="whitespace-nowrap text-xs text-amber-700">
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
        ? "border-amber-200 bg-amber-50 text-amber-700"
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
