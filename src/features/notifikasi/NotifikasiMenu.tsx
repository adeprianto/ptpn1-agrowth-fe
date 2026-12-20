"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { cn } from "cn";
import { useToast } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatDate, todayIso } from "@/lib/format";
import { getNotifikasi, tandaiDibaca, tandaiSemuaDibaca, type Notifikasi } from "./api";

interface NotifikasiMenuProps {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}

/**
 * Lonceng di header. Diambil ulang tiap pindah halaman (header tidak ikut
 * dimuat ulang saat navigasi) dan tiap dropdown dibuka; tidak real-time.
 */
export function NotifikasiMenu({ open, onToggle, onClose }: NotifikasiMenuProps) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const panelId = useId();
  const judulId = useId();
  const loncengRef = useRef<HTMLButtonElement>(null);
  const [menandaiSemua, setMenandaiSemua] = useState(false);
  const notif = useAsyncData(getNotifikasi, { deps: [pathname] });
  // selama diambil ulang, angka lama tetap tampil supaya titiknya tidak berkedip
  const [terakhir, setTerakhir] = useState(notif.data);
  if (notif.data && notif.data !== terakhir) setTerakhir(notif.data);
  const data = notif.data ?? terakhir;
  const belumDibaca = data?.belumDibaca ?? 0;

  const toggle = () => {
    if (!open) notif.refresh();
    onToggle();
  };

  const buka = async (item: Notifikasi) => {
    onClose();
    // gagal menandai tidak boleh menghalangi pindah ke laporannya
    if (!item.dibaca) await tandaiDibaca(item.id).catch(() => undefined);
    router.push(item.href);
    notif.refresh();
  };

  const bacaSemua = async () => {
    setMenandaiSemua(true);
    try {
      await tandaiSemuaDibaca();
      notif.refresh();
    } catch (caught) {
      toast.error("Notifikasi gagal ditandai dibaca", (caught as Error).message);
    } finally {
      setMenandaiSemua(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const tutupDenganEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      onClose();
      loncengRef.current?.focus();
    };
    document.addEventListener("keydown", tutupDenganEscape);
    return () => document.removeEventListener("keydown", tutupDenganEscape);
  }, [open, onClose]);

  return (
    <div className="relative">
      <button
        ref={loncengRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={belumDibaca > 0 ? `Notifikasi, ${belumDibaca} belum dibaca` : "Notifikasi"}
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 active:bg-slate-200 pointer-coarse:h-11 pointer-coarse:w-11"
      >
        <Bell aria-hidden="true" className="h-5 w-5" />
        {belumDibaca > 0 && (
          <span
            aria-hidden="true"
            className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-semibold leading-none text-white"
          >
            {belumDibaca > 9 ? "9+" : belumDibaca}
          </span>
        )}
      </button>

      {open && (
        <>
          {/* Backdrop untuk close-on-click-outside */}
          <div className="fixed inset-0 z-10" onClick={onClose} />
          {/* di ponsel lonceng tidak di ujung kanan (ada tombol profil), jadi panel menempel ke tepi layar, bukan ke lonceng */}
          <section
            id={panelId}
            aria-labelledby={judulId}
            className="fixed inset-x-3 top-[4.5rem] z-20 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
          >
            <div className="flex items-center justify-between gap-2 px-3 py-2">
              <h2 id={judulId} className="text-sm font-semibold text-slate-700">Notifikasi</h2>
              {belumDibaca > 0 && (
                <button
                  type="button"
                  onClick={bacaSemua}
                  disabled={menandaiSemua}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-primary-700 hover:bg-primary-50 active:bg-primary-100 disabled:opacity-60 pointer-coarse:min-h-11"
                >
                  {menandaiSemua ? "Menandai..." : "Tandai semua dibaca"}
                </button>
              )}
            </div>

            {!data && notif.error ? (
              <div className="px-3 py-6 text-center">
                <p className="text-sm text-slate-500">Notifikasi gagal dimuat.</p>
                <button
                  type="button"
                  onClick={notif.refresh}
                  className="mt-2 rounded-lg px-3 py-1.5 text-sm font-medium text-primary-700 hover:bg-primary-50 active:bg-primary-100 pointer-coarse:min-h-11"
                >
                  Coba lagi
                </button>
              </div>
            ) : !data ? (
              <p className="px-3 py-6 text-center text-sm text-slate-500">Memuat notifikasi...</p>
            ) : data.items.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-slate-500">Belum ada notifikasi</p>
            ) : (
              <ul className="max-h-96 overflow-y-auto">
                {data.items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => buka(item)}
                      className="flex w-full gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50 active:bg-slate-100"
                    >
                      <span
                        aria-hidden="true"
                        className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", item.dibaca ? "bg-transparent" : "bg-primary-600")}
                      />
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-sm", item.dibaca ? "text-slate-600" : "font-medium text-slate-900")}>
                          {item.judul}
                          {!item.dibaca && <span className="sr-only"> (belum dibaca)</span>}
                        </span>
                        <span className="mt-0.5 block text-sm text-slate-600">{item.laporan}</span>
                        <span className="mt-1 block text-xs text-slate-500">{formatDate(todayIso(new Date(item.dibuat)), "short")}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
