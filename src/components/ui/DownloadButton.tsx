"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { Download } from "lucide-react";
import { cn } from "cn";
import { Button, type ButtonSize } from "./Button";
import { ProgressBar } from "./ProgressBar";
import { useToast } from "./Toast";

interface DownloadButtonProps {
  /** Membuat lalu menyimpan file. Error yang dilempar tampil sebagai toast. */
  onDownload: () => Promise<void>;
  /** Label: "Unduh" + nama file + format, mis. "Unduh Template (.xlsx)" */
  children: ReactNode;
  size?: ButtonSize;
  /** Teks tombol selama file disiapkan */
  loadingLabel?: string;
  /** Deskripsi toast berhasil, mis. nama file */
  successDetail?: string;
  errorTitle?: string;
  /** Isi file, selalu terlihat di bawah tombol */
  hint?: ReactNode;
  /** Diisi = tombol nonaktif, alasannya tampil menggantikan hint */
  disabledReason?: string;
  /** Nonaktif tanpa alasan tertulis, mis. saat alasannya sudah tampil di dekat tombol */
  disabled?: boolean;
  /** "end" untuk tombol di kanan atas halaman: keterangannya ikut rata kanan */
  align?: "start" | "end";
  /**
   * Isi untuk file yang lama dibuat, mis. "biasanya 20–40 detik": selama proses
   * tampil bar berjalan dan lama menunggu. Bar tanpa persen karena server tidak
   * mengabarkan sudah sampai mana.
   */
  estimate?: string;
}

/**
 * Tombol unduh standar aplikasi: teks berganti selama file disiapkan,
 * toast saat berhasil atau gagal, dan keterangan isi file yang selalu terlihat.
 *
 * @example
 * <DownloadButton onDownload={downloadTemplate}>Unduh Template (.xlsx)</DownloadButton>
 */
export function DownloadButton({
  onDownload,
  children,
  size = "md",
  loadingLabel = "Menyiapkan file...",
  successDetail = "Cek folder Unduhan di browser.",
  errorTitle = "File gagal diunduh",
  hint,
  disabledReason,
  disabled = false,
  align = "start",
  estimate,
}: DownloadButtonProps) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const noteId = useId();
  const showProgress = loading && Boolean(estimate);
  const note = showProgress ? `${elapsed} dtk · ${estimate}` : (disabledReason ?? hint);

  useEffect(() => {
    if (!showProgress) return;
    const started = Date.now();
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => {
      clearInterval(timer);
      setElapsed(0);
    };
  }, [showProgress]);

  async function handleClick() {
    setLoading(true);
    try {
      await onDownload();
      toast.success("File berhasil diunduh", successDetail);
    } catch (err) {
      toast.error(errorTitle, (err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={cn("flex flex-col items-start gap-1", align === "end" && "sm:items-end")}>
      <Button
        variant="outline"
        size={size}
        icon={Download}
        loading={loading}
        disabled={disabled || Boolean(disabledReason)}
        onClick={handleClick}
        aria-describedby={note ? noteId : undefined}
      >
        {loading ? loadingLabel : children}
      </Button>
      {showProgress && <ProgressBar label={loadingLabel} className="h-1" />}
      {note && (
        <p
          id={noteId}
          className={cn(
            "text-xs",
            disabledReason ? "text-amber-700" : "text-slate-500",
            align === "end" && "sm:text-right",
          )}
        >
          {note}
        </p>
      )}
    </div>
  );
}
