"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "cn";

/** Lebar maksimum tooltip (24rem), sama dengan max-w-96 di bawah */
const MAX_WIDTH = 384;
const GAP = 6;
const EDGE = 8;
/** Tinggi kira-kira satu-dua baris tooltip; kurang dari ini di atas, tooltip pindah ke bawah */
const MIN_SPACE_ABOVE = 48;
/** Jeda hover supaya tooltip tidak berkedip saat kursor melintasi baris tabel */
const HOVER_DELAY = 300;

export interface TooltipPlacement {
  left: number;
  top: number;
  /** true: tooltip di atas teks (perlu translateY(-100%)) */
  above: boolean;
}

/** Posisi tooltip: rata kiri dengan teks, tidak keluar layar, pindah ke bawah kalau atasnya sempit. */
export function placeTooltip(
  rect: Pick<DOMRect, "left" | "top" | "bottom">,
  viewportWidth: number,
): TooltipPlacement {
  const above = rect.top >= MIN_SPACE_ABOVE;
  const left = Math.max(EDGE, Math.min(rect.left, viewportWidth - EDGE - MAX_WIDTH));
  return { left, above, top: above ? rect.top - GAP : rect.bottom + GAP };
}

/**
 * Teks satu baris yang dipotong "..." bila tidak muat. Saat benar-benar
 * terpotong, teks lengkapnya muncul sebagai tooltip ketika disorot mouse
 * atau difokus keyboard. Atribut `title` bawaan browser lambat muncul dan
 * tidak bisa dibuka dari keyboard.
 *
 * Fokus: kalau teks ada di dalam (atau berisi) link/tombol, atau di dalam
 * label checkbox, tooltip ikut fokus elemen itu; kalau tidak, teks yang
 * terpotong sendiri bisa difokus lewat Tab.
 *
 * Tooltip hanya tampilan (`aria-hidden`): pembaca layar sudah membaca teks
 * lengkapnya, karena teks hanya dipotong secara visual.
 *
 * @example
 * <TruncatedText className="text-sm font-medium">{program.nama}</TruncatedText>
 */
export function TruncatedText({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [tip, setTip] = useState<{ text: string; placement: TooltipPlacement } | null>(null);
  // timer tutup bersama, supaya kursor bisa pindah dari teks ke tooltip tanpa tooltip hilang
  const hideTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const label = el.closest("label");
    const focusTarget =
      el.querySelector<HTMLElement>("a[href], button") ??
      // tabindex="-1" (mis. panel Modal) bukan titik Tab, jadi tidak dihitung
      el.parentElement?.closest<HTMLElement>('a[href], button, [tabindex]:not([tabindex="-1"])') ??
      label?.control ??
      null;

    const isTruncated = () => el.scrollWidth > el.clientWidth;

    // tanpa elemen fokus lain, teks yang terpotong jadi titik Tab sendiri
    const observer = new ResizeObserver(() => {
      if (focusTarget) return;
      if (isTruncated()) el.tabIndex = 0;
      else el.removeAttribute("tabindex");
    });
    observer.observe(el);

    let hoverTimer: number | undefined;
    const show = () => {
      window.clearTimeout(hideTimer.current);
      if (!isTruncated()) return;
      setTip({
        text: el.textContent ?? "",
        placement: placeTooltip(el.getBoundingClientRect(), window.innerWidth),
      });
    };
    const onEnter = () => {
      window.clearTimeout(hoverTimer);
      hoverTimer = window.setTimeout(show, HOVER_DELAY);
    };
    const onLeave = () => {
      window.clearTimeout(hoverTimer);
      hideTimer.current = window.setTimeout(() => setTip(null), 100);
    };
    const onBlur = () => setTip(null);

    const focusEl = focusTarget ?? el;
    el.addEventListener("mouseenter", onEnter);
    el.addEventListener("mouseleave", onLeave);
    focusEl.addEventListener("focus", show);
    focusEl.addEventListener("blur", onBlur);

    return () => {
      observer.disconnect();
      window.clearTimeout(hoverTimer);
      window.clearTimeout(hideTimer.current);
      el.removeEventListener("mouseenter", onEnter);
      el.removeEventListener("mouseleave", onLeave);
      focusEl.removeEventListener("focus", show);
      focusEl.removeEventListener("blur", onBlur);
    };
  }, []);

  // listener global hanya selama tooltip terbuka, karena komponen ini bisa ada ratusan di tabel
  const open = tip !== null;
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setTip(null);
    };
    // tooltip ber-posisi fixed: ikut pindah saat halaman/tabel digulir. Tidak
    // ditutup, karena fokus lewat Tab sendiri ikut menggulir teks ke layar.
    const follow = () => {
      const el = ref.current;
      if (!el) return;
      const placement = placeTooltip(el.getBoundingClientRect(), window.innerWidth);
      setTip((current) => current && { ...current, placement });
    };
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", follow, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", follow, true);
    };
  }, [open]);

  return (
    <>
      <span ref={ref} className={cn("truncate", className)}>
        {children}
      </span>
      {tip &&
        createPortal(
          <div
            aria-hidden
            onMouseEnter={() => window.clearTimeout(hideTimer.current)}
            onMouseLeave={() => setTip(null)}
            style={{ left: tip.placement.left, top: tip.placement.top }}
            className={cn(
              // di atas modal (z-50) dan toast (z-60), karena dipakai juga di dalam modal
              "fixed z-70 max-w-96",
              tip.placement.above && "-translate-y-full",
              "rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium break-words text-white shadow-lg",
            )}
          >
            {tip.text}
          </div>,
          document.body,
        )}
    </>
  );
}
