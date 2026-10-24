"use client";

import type { ReactNode } from "react";
import { Button, Modal, ModalActions } from "@/components/ui";

/** Satu baris dampak, mis. { label: "Peserta", value: "24" } */
export interface ConfirmImpact {
  label: string;
  value: string;
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  /**
   * Ringkasan data yang akan hilang, tampil sebagai daftar dua kolom. Isi hanya
   * dengan angka yang benar-benar ada di data; jangan mengarang.
   */
  impact?: ConfirmImpact[];
  /** Isi bebas di bawah deskripsi, untuk dampak yang tidak cocok jadi daftar */
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "danger";
  /** Tampilkan spinner di tombol konfirmasi selama aksinya berjalan */
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Dialog konfirmasi sebelum aksi yang tidak bisa dibatalkan, mis. hapus data.
 *
 * Untuk `variant="danger"` fokus awal ada di tombol Batal, jadi Enter yang
 * tidak sengaja tidak langsung menghapus.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  impact,
  children,
  confirmLabel = "Konfirmasi",
  cancelLabel = "Batal",
  variant = "default",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const danger = variant === "danger";

  return (
    <Modal
      open={open}
      onClose={onCancel}
      size="sm"
      title={title}
      hideCloseButton
      // selama aksinya berjalan, dialog tidak bisa ditutup lewat Escape atau
      // klik area gelap — permintaannya sudah terlanjur dikirim ke backend
      dismissable={!loading}
      footer={
        <ModalActions>
          <Button variant="ghost" disabled={loading} onClick={onCancel} autoFocus={danger}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? "danger" : "primary"} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </ModalActions>
      }
    >
      <div className="space-y-3 text-sm text-slate-500">
        {description && <p>{description}</p>}

        {impact && impact.length > 0 && (
          <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {impact.map((item) => (
              <div key={item.label} className="flex items-baseline justify-between gap-3 px-3 py-2">
                <dt>{item.label}</dt>
                <dd className="text-right font-semibold text-slate-800">{item.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {children}

        {/* selalu tampil, bukan hanya saat deskripsi kosong */}
        <p className="text-xs text-slate-500">Tindakan ini tidak bisa dibatalkan.</p>
      </div>
    </Modal>
  );
}
