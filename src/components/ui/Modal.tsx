"use client";

import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "cn";

export type ModalSize = "sm" | "md" | "lg" | "xl" | "full";

const sizeClass: Record<ModalSize, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-5xl",
  full: "max-w-[95vw]",
};

interface ModalProps {
  /** Modal tidak dirender sama sekali saat false, jadi isinya selalu mulai segar */
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  size?: ModalSize;
  /** Footer biasanya diisi tombol aksi; pakai `ModalActions` supaya rata kanan */
  footer?: ReactNode;
  /** Sembunyikan tombol X di pojok kanan atas */
  hideCloseButton?: boolean;
  /** Matikan penutupan lewat klik area gelap / tombol Escape */
  dismissable?: boolean;
  children: ReactNode;
  className?: string;
}

/** Lama animasi keluar, sama dengan --animate-*-out di globals.css */
const EXIT_MS = 120;

/** Elemen yang bisa menerima fokus lewat Tab */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Dialog melayang: dirender lewat portal ke `document.body`, menutup lewat
 * Escape atau klik area gelap, dan mengunci scroll halaman di belakangnya.
 *
 * Fokus: saat dibuka, fokus pindah ke dialog (kecuali isinya sudah memegang
 * fokus, mis. tombol ber-`autoFocus`); Tab berputar di dalam dialog; saat
 * ditutup, fokus kembali ke elemen yang membukanya.
 *
 * @example
 * <Modal
 *   open={open}
 *   onClose={close}
 *   title="Tambah Regional"
 *   footer={<ModalActions><Button onClick={save}>Simpan</Button></ModalActions>}
 * >
 *   <Field label="Nama"><Input value={nama} onChange={onChange} /></Field>
 * </Modal>
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  size = "md",
  footer,
  hideCloseButton = false,
  dismissable = true,
  children,
  className,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  // modal tetap dirender sebentar setelah open=false supaya animasi keluarnya terlihat
  const [prevOpen, setPrevOpen] = useState(open);
  const [exiting, setExiting] = useState(false);
  if (prevOpen !== open) {
    setPrevOpen(open);
    setExiting(!open);
  }

  useEffect(() => {
    if (!exiting) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setExiting(false), reduced ? 0 : EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [exiting]);

  // Hanya bergantung pada `open`: onClose sering fungsi baru tiap render, dan
  // fokus tidak boleh direbut ulang setiap kali komponen induk dirender.
  useEffect(() => {
    if (!open) return;

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    if (dialog && !dialog.contains(document.activeElement)) dialog.focus();

    return () => {
      if (previous?.isConnected) previous.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && dismissable) onClose();
      if (event.key === "Tab") trapTab(event);
    }

    /** Tab di elemen terakhir kembali ke yang pertama, dan sebaliknya. */
    function trapTab(event: KeyboardEvent) {
      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      const outside = !dialog.contains(active);

      if (event.shiftKey && (active === first || active === dialog || outside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || outside)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    // cegah halaman di belakang ikut tergulir
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, dismissable, onClose]);

  // portal hanya bisa dibuat di browser
  if ((!open && !exiting) || typeof document === "undefined") return null;

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 sm:p-4",
        open ? "animate-overlay-in" : "pointer-events-none animate-overlay-out",
        "motion-reduce:animate-none",
      )}
      onMouseDown={(event) => {
        // klik di area gelap menutup modal
        if (dismissable && event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        // bisa difokus lewat kode (bukan Tab) supaya fokus tidak tertinggal di halaman belakang
        tabIndex={-1}
        className={cn(
          // tata letak
          "flex w-full flex-col outline-none",
          // ukuran — dvh, bukan vh, supaya bilah alamat browser ponsel ikut dihitung
          "max-h-[90dvh]",
          // tampilan
          "rounded-2xl bg-white shadow-xl",
          // lebar maksimum per ukuran, lihat sizeClass
          sizeClass[size],
          open ? "animate-dialog-in" : "animate-dialog-out",
          "motion-reduce:animate-none",
          className,
        )}
      >
        <ModalContent
          live={open}
          title={title}
          description={description}
          footer={footer}
          hideCloseButton={hideCloseButton}
          onClose={onClose}
        >
          {children}
        </ModalContent>
      </div>
    </div>,
    document.body,
  );
}

interface ModalContentProps
  extends Pick<ModalProps, "title" | "description" | "footer" | "hideCloseButton" | "onClose" | "children"> {
  live: boolean;
}

/**
 * Isi modal dibekukan selama animasi keluar: pemanggil biasanya sudah
 * mengosongkan datanya (mis. `hapus.target` jadi null), dan isi yang ikut
 * kosong sesaat sebelum hilang terlihat seperti kedipan.
 */
const ModalContent = memo(
  function ModalContent({
    title,
    description,
    footer,
    hideCloseButton,
    onClose,
    children,
  }: ModalContentProps) {
    return (
      <>
        {(title || !hideCloseButton) && (
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
            <div>
              {title && (
                <h2 className="text-lg font-bold text-slate-900">{title}</h2>
              )}
              {description && (
                <p className="mt-0.5 text-sm text-slate-500">{description}</p>
              )}
            </div>
            {!hideCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">{children}</div>

        {footer && (
          <div className="border-t border-slate-100 px-4 py-4 sm:px-6">{footer}</div>
        )}
      </>
    );
  },
  // selama keluar (next.live false) render terakhir dipakai ulang
  (_prev, next) => !next.live,
);

/** Baris tombol di footer modal: rata kanan, atau terpisah kalau ada `secondary`. */
export function ModalActions({
  children,
  secondary,
}: {
  children: ReactNode;
  /** Aksi sekunder yang ditaruh di kiri, mis. tombol hapus semua filter */
  secondary?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>{secondary}</div>
      <div className="flex gap-2">{children}</div>
    </div>
  );
}
