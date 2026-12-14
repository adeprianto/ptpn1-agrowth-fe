"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "cn";

/**
 * success = berhasil; warning = berhasil tetapi ada catatan (mis. upload
 * tersimpan namun ada peserta belum terdaftar); info = kabar netral.
 */
export type ToastTone = "success" | "error" | "warning" | "info";

export interface ToastOptions {
  /** Tautan tindak lanjut di bawah deskripsi, mis. ke halaman yang perlu dicek */
  action?: { label: string; href: string };
}

interface ToastItem extends ToastOptions {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string;
  /** Sedang beranimasi keluar; dibuang dari daftar setelah EXIT_MS */
  leaving?: boolean;
}

type ShowToast = (title: string, description?: string, options?: ToastOptions) => void;

export interface ToastApi {
  success: ShowToast;
  error: ShowToast;
  warning: ShowToast;
  info: ShowToast;
}

const toneStyle: Record<ToastTone, { icon: LucideIcon; iconColor: string; bar: string }> = {
  success: { icon: CheckCircle2, iconColor: "text-primary-600", bar: "bg-primary-500" },
  error: { icon: XCircle, iconColor: "text-rose-500", bar: "bg-rose-500" },
  warning: { icon: AlertTriangle, iconColor: "text-secondary-600", bar: "bg-secondary-400" },
  info: { icon: Info, iconColor: "text-tertiary-600", bar: "bg-tertiary-600" },
};

/**
 * Pesan gagal & bercatatan biasanya lebih panjang (mis. alasan 409, jumlah
 * yang perlu dicek), jadi tampil lebih lama.
 */
const DURATION: Record<ToastTone, number> = { success: 4000, info: 4000, error: 8000, warning: 8000 };

/** Toast lama dibuang supaya layar tidak penuh kalau aksi diulang-ulang. */
const MAX_VISIBLE = 4;

/** Lama toast memudar sambil menutup celahnya, sama dengan duration-150 di ToastProvider */
const EXIT_MS = 150;

const ToastContext = createContext<ToastApi | null>(null);

const noopSubscribe = () => () => {};

/** false saat render di server & hidrasi pertama, true setelahnya di browser. */
function useIsClient() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/**
 * Notifikasi singkat di pojok kanan atas. Dipasang sekali di root layout,
 * jadi toast tetap terlihat walau halaman berpindah — mis. form yang langsung
 * kembali ke daftar setelah berhasil disimpan.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);
  // portal baru dibuat di browser supaya hasil hidrasi sama dengan HTML server
  const isClient = useIsClient();

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast)));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(
      () => setToasts((prev) => prev.filter((toast) => toast.id !== id)),
      reduced ? 0 : EXIT_MS,
    );
  }, []);

  const show = useCallback(
    (tone: ToastTone, title: string, description?: string, options?: ToastOptions) => {
      const id = ++nextId.current;
      setToasts((prev) =>
        [...prev, { id, tone, title, description, action: options?.action }].slice(-MAX_VISIBLE),
      );
    },
    [],
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (title, description, options) => show("success", title, description, options),
      error: (title, description, options) => show("error", title, description, options),
      warning: (title, description, options) => show("warning", title, description, options),
      info: (title, description, options) => show("info", title, description, options),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      {isClient &&
        createPortal(
          <div
            aria-live="polite"
            className={cn(
              // posisi: di atas modal (z-50) supaya tetap terlihat
              "pointer-events-none fixed inset-x-4 top-4 z-60",
              "sm:inset-x-auto sm:right-4 sm:w-96",
              // tata letak; jarak antar toast lewat pb-2 per item supaya ikut menyusut saat keluar
              "flex flex-col",
            )}
          >
            {toasts.map((toast) => (
              // grid 1fr → 0fr: tinggi menyusut, toast di bawahnya naik perlahan
              <div
                key={toast.id}
                className={cn(
                  "grid transition-[grid-template-rows,opacity,translate] duration-150 ease-in",
                  "motion-reduce:transition-none",
                  toast.leaving ? "grid-rows-[0fr] translate-x-4 opacity-0" : "grid-rows-[1fr]",
                )}
              >
                {/* overflow-hidden hanya saat keluar, supaya bayangan kartu tidak terpotong */}
                <div className={cn("min-h-0 pb-2", toast.leaving && "overflow-hidden")}>
                  <ToastCard toast={toast} onDismiss={dismiss} />
                </div>
              </div>
            ))}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  );
}

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem;
  onDismiss: (id: number) => void;
}) {
  const [paused, setPaused] = useState(false);
  const { icon: Icon, iconColor, bar } = toneStyle[toast.tone];

  // hitung mundur berhenti selama kursor di atas toast supaya sempat dibaca
  useEffect(() => {
    if (paused || toast.leaving) return;
    const timer = window.setTimeout(() => onDismiss(toast.id), DURATION[toast.tone]);
    return () => window.clearTimeout(timer);
  }, [paused, toast.id, toast.tone, toast.leaving, onDismiss]);

  return (
    <div
      // error & catatan diumumkan segera; sisanya sopan lewat aria-live kontainer
      role={toast.tone === "error" || toast.tone === "warning" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={cn(
        // tata letak
        "relative flex gap-3 overflow-hidden",
        // toast yang sedang keluar tidak bisa diklik lagi
        !toast.leaving && "pointer-events-auto",
        // tampilan
        "rounded-xl border border-slate-200 bg-white py-3 pr-3 pl-4 shadow-lg",
        "animate-toast-in",
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1", bar)} />
      <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", iconColor)} />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-medium text-slate-800">{toast.title}</p>
        {toast.description && (
          <p className="mt-0.5 break-words text-slate-500">{toast.description}</p>
        )}
        {toast.action && (
          <Link
            href={toast.action.href}
            onClick={() => onDismiss(toast.id)}
            className="mt-1 inline-block font-medium text-primary-700 underline-offset-2 hover:underline"
          >
            {toast.action.label}
          </Link>
        )}
      </div>
      <button
        type="button"
        aria-label="Tutup notifikasi"
        onClick={() => onDismiss(toast.id)}
        className="shrink-0 self-start rounded-md p-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-600"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

/**
 * @example
 * const toast = useToast();
 * toast.success("Unit berhasil disimpan");
 * toast.error("Unit gagal dihapus", "Unit masih punya pegawai.");
 * toast.warning("Upload selesai dengan catatan", "2 peserta belum terdaftar", {
 *   action: { label: "Lihat peserta belum terdaftar", href: "/dashboard/peserta-belum-terdaftar" },
 * });
 */
export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast harus dipakai di dalam <ToastProvider>");
  return context;
}
