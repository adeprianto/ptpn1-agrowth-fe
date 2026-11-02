"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Check, LoaderCircle, X } from "lucide-react";
import { cn } from "cn";
import { ProgressBar } from "@/components/ui";
import { useElapsedSeconds } from "../hooks/useElapsedSeconds";

/** Tahap upload laporan; `uploading` + `checking` terjadi dalam satu request pratinjau. */
export type UploadStage = "idle" | "uploading" | "checking" | "preview" | "saving" | "done";

/** Langkah yang tampil di stepper. */
export type UploadStep = "upload" | "check" | "preview" | "save";

type StepStatus = "waiting" | "running" | "done" | "warning" | "failed";

const STEPS: { key: UploadStep; label: string; active: string }[] = [
  { key: "upload", label: "Unggah", active: "Mengunggah file" },
  { key: "check", label: "Periksa", active: "Memeriksa data" },
  { key: "preview", label: "Pratinjau", active: "Pratinjau siap" },
  { key: "save", label: "Simpan", active: "Menyimpan laporan" },
];

/** Posisi tahap di stepper; `done` = melewati semua langkah. */
const STAGE_INDEX: Record<UploadStage, number> = {
  idle: 0,
  uploading: 0,
  checking: 1,
  preview: 2,
  saving: 3,
  done: STEPS.length,
};

/** Tahap yang sedang berjalan menunggu server (lamanya tidak terukur). */
const RUNNING_STAGES: UploadStage[] = ["uploading", "checking", "saving"];

/** Bar unggah baru ditampilkan kalau unggahan lebih lama dari ini, supaya file kecil tidak berkedip. */
const UPLOAD_BAR_DELAY_MS = 400;

interface UploadStagesProps {
  stage: UploadStage;
  /** Langkah yang gagal karena sistem (jaringan, 5xx, timeout) */
  failedStep?: UploadStep | null;
  /** Pratinjau punya error data: langkah Pratinjau diberi tanda peringatan */
  hasDataErrors?: boolean;
  /** Persen unggah 0–100; null kalau ukuran tidak diketahui */
  uploadPercent: number | null;
  bytesLoaded: number;
  bytesTotal: number;
  /** Subteks tahap menyimpan, mis. "Menyimpan 24 laporan baru dan mengganti 3 laporan." */
  saveSummary?: string;
  /** Subteks tahap memeriksa; bawaan untuk laporan PSDM */
  checkingDetail?: string;
  /** Judul tahap menyimpan; bawaan "Menyimpan laporan…" */
  savingLabel?: string;
}

/**
 * Stepper Unggah → Periksa → Pratinjau → Simpan + panel progres tahap yang
 * sedang berjalan. Persen hanya tampil untuk unggah file (terukur); tahap lain
 * memakai bar indeterminate dan pesan tambahan bila prosesnya lama.
 */
export function UploadStages({
  stage,
  failedStep,
  hasDataErrors = false,
  uploadPercent,
  bytesLoaded,
  bytesTotal,
  saveSummary,
  checkingDetail,
  savingLabel,
}: UploadStagesProps) {
  const statuses = stepStatuses(stage, failedStep, hasDataErrors);
  const currentIndex = Math.min(
    failedStep ? STEPS.findIndex((step) => step.key === failedStep) : STAGE_INDEX[stage],
    STEPS.length - 1,
  );
  const current = STEPS[currentIndex];
  const currentLabel =
    stage === "done"
      ? "Selesai"
      : `Langkah ${currentIndex + 1} dari ${STEPS.length}: ${
          stage === "idle" && !failedStep ? "Pilih file" : current.active
        }`;

  return (
    <div className="space-y-3">
      {/* label tahap untuk pembaca layar; panel di bawah sengaja tidak di-aria-live supaya persen tidak dibacakan terus */}
      <p className="sr-only" aria-live="polite">
        {statuses[currentIndex] === "failed" ? `${currentLabel} gagal` : currentLabel}
      </p>

      {/* layar sempit: hanya langkah aktif */}
      <p className="text-sm font-medium text-slate-700 sm:hidden" aria-hidden>
        {currentLabel}
      </p>

      <ol className="hidden items-center gap-2 sm:flex" aria-hidden>
        {STEPS.map((step, index) => (
          <li key={step.key} className="flex flex-1 items-center gap-2 last:flex-none">
            <StepBadge status={statuses[index]} number={index + 1} />
            <span
              className={cn(
                "whitespace-nowrap text-sm",
                statuses[index] === "waiting" ? "text-slate-500" : "font-medium text-slate-700",
                statuses[index] === "failed" && "text-rose-700",
              )}
            >
              {step.label}
            </span>
            {index < STEPS.length - 1 && (
              <span
                className={cn(
                  "h-px flex-1",
                  statuses[index] === "done" ? "bg-primary-300" : "bg-slate-200",
                )}
              />
            )}
          </li>
        ))}
      </ol>

      {RUNNING_STAGES.includes(stage) && (
        <ProgressPanel
          stage={stage}
          uploadPercent={uploadPercent}
          bytesLoaded={bytesLoaded}
          bytesTotal={bytesTotal}
          saveSummary={saveSummary}
          checkingDetail={checkingDetail}
          savingLabel={savingLabel}
        />
      )}
    </div>
  );
}

function stepStatuses(stage: UploadStage, failedStep: UploadStep | null | undefined, hasDataErrors: boolean) {
  const failedIndex = failedStep ? STEPS.findIndex((step) => step.key === failedStep) : -1;
  const stageIndex = STAGE_INDEX[stage];

  return STEPS.map((step, index): StepStatus => {
    if (failedIndex >= 0) {
      if (index < failedIndex) return "done";
      return index === failedIndex ? "failed" : "waiting";
    }
    if (index < stageIndex) return "done";
    if (index > stageIndex) return "waiting";
    if (step.key === "preview") return hasDataErrors ? "warning" : "done";
    return RUNNING_STAGES.includes(stage) ? "running" : "waiting";
  });
}

function StepBadge({ status, number }: { status: StepStatus; number: number }) {
  const base = "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold";

  switch (status) {
    case "done":
      return (
        <span className={cn(base, "bg-primary-600 text-white")}>
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      );
    case "running":
      return (
        <span className={cn(base, "bg-primary-100 text-primary-700 ring-2 ring-primary-500")}>
          <LoaderCircle className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
        </span>
      );
    case "warning":
      return (
        <span className={cn(base, "bg-secondary-100 text-secondary-700")}>
          <AlertTriangle className="h-3.5 w-3.5" />
        </span>
      );
    case "failed":
      return (
        <span className={cn(base, "bg-rose-100 text-rose-700")}>
          <X className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      );
    default:
      return <span className={cn(base, "bg-slate-100 text-slate-500")}>{number}</span>;
  }
}

function ProgressPanel({
  stage,
  uploadPercent,
  bytesLoaded,
  bytesTotal,
  saveSummary,
  checkingDetail = "Membaca baris, mencocokkan program dan peserta, menghitung biaya.",
  savingLabel = "Menyimpan laporan…",
}: Omit<UploadStagesProps, "failedStep" | "hasDataErrors">) {
  const uploading = stage === "uploading";
  const showUploadBar = useDelayedFlag(uploading, UPLOAD_BAR_DELAY_MS);
  // detik tidak ditampilkan; hanya dipakai untuk memunculkan pesan "masih berjalan"
  const elapsed = useElapsedSeconds(stage === "checking" || stage === "saving");

  let label: string;
  let detail: string | undefined;
  let value: number | undefined;

  if (uploading) {
    label = "Mengunggah file…";
    // file kecil selesai dalam sekejap: tetap bar indeterminate supaya langsung lanjut ke Periksa tanpa berkedip
    if (showUploadBar && uploadPercent !== null) {
      value = uploadPercent;
      label = `Mengunggah file… ${uploadPercent}%`;
      detail = `${formatBytes(bytesLoaded)} dari ${formatBytes(bytesTotal)}`;
    }
  } else if (stage === "checking") {
    label = "Memeriksa data…";
    detail = checkingDetail;
  } else {
    label = savingLabel;
    detail = saveSummary;
  }

  const notice =
    elapsed >= 60
      ? "Proses lebih lama dari biasanya. File besar memang butuh waktu."
      : elapsed >= 15
        ? "Masih berjalan. Mohon jangan tutup atau muat ulang halaman."
        : null;

  return (
    <div className="space-y-2 rounded-lg border border-primary-100 bg-primary-50/50 px-4 py-3">
      <p className="text-sm font-medium text-slate-800">{label}</p>
      <ProgressBar value={value} label={label} />
      {detail && <p className="text-xs text-slate-500">{detail}</p>}
      {notice && <p className="text-xs font-medium text-secondary-700">{notice}</p>}
    </div>
  );
}

/** true setelah `active` bertahan selama `delayMs`; langsung false saat `active` false. */
function useDelayedFlag(active: boolean, delayMs: number): boolean {
  const [passed, setPassed] = useState(false);

  useEffect(() => {
    if (!active) return;

    const id = window.setTimeout(() => setPassed(true), delayMs);
    return () => {
      window.clearTimeout(id);
      setPassed(false);
    };
  }, [active, delayMs]);

  return active && passed;
}

/** 1468006 -> "1,4 MB" */
function formatBytes(bytes: number): string {
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;

  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }

  return `${value.toLocaleString("id-ID", { maximumFractionDigits: unit === 0 ? 0 : 1 })} ${units[unit]}`;
}
