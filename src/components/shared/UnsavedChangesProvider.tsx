"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "./ConfirmDialog";

/** Minta konfirmasi sebelum pindah ke `href`; null di luar provider. */
const UnsavedChangesContext = createContext<((href: string) => void) | null>(null);

/**
 * Dialog "Tinggalkan halaman ini?" untuk form yang belum disimpan. Dipasang
 * sekali di `MainLayout`; form mendaftar lewat `useUnsavedChangesGuard`
 * (biasanya otomatis lewat prop `dirty` di `FormPageLayout`).
 */
export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  function leave() {
    if (pendingHref === null) return;
    setPendingHref(null);
    // navigasi dari kode tidak melewati pencegat klik maupun beforeunload,
    // dan form yang dilepas setelahnya ikut melepas penjaganya
    router.push(pendingHref);
  }

  return (
    <UnsavedChangesContext.Provider value={setPendingHref}>
      {children}
      <ConfirmDialog
        open={pendingHref !== null}
        title="Tinggalkan halaman ini?"
        description="Perubahan yang belum disimpan akan hilang."
        confirmLabel="Tinggalkan"
        cancelLabel="Tetap di halaman"
        variant="danger"
        onConfirm={leave}
        onCancel={() => setPendingHref(null)}
      />
    </UnsavedChangesContext.Provider>
  );
}

/**
 * Selama `dirty` true: tutup tab / muat ulang memunculkan peringatan bawaan
 * browser, dan klik tautan internal (menu, breadcrumb, Batal, panah kembali)
 * dihentikan dulu untuk dikonfirmasi.
 *
 * Tidak mencakup tombol Back/Forward browser: App Router tidak punya cara
 * resmi membatalkan `popstate`.
 */
export function useUnsavedChangesGuard(dirty: boolean): void {
  const requestLeave = useContext(UnsavedChangesContext);
  const onLinkClick = useCallback(
    (event: MouseEvent) => {
      const href = internalHrefToGuard(event);
      if (href === null) return;

      // Listener capture di window jalan sebelum listener React (yang
      // terpasang di document), jadi onClick milik <Link> tidak sempat
      // memindahkan halaman.
      event.preventDefault();
      event.stopPropagation();
      requestLeave?.(href);
    },
    [requestLeave],
  );

  useEffect(() => {
    if (!dirty) return;

    function warnBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }

    window.addEventListener("beforeunload", warnBeforeUnload);
    window.addEventListener("click", onLinkClick, true);
    return () => {
      window.removeEventListener("beforeunload", warnBeforeUnload);
      window.removeEventListener("click", onLinkClick, true);
    };
  }, [dirty, onLinkClick]);
}

/** Tujuan klik tautan yang perlu dikonfirmasi; null kalau klik dibiarkan lewat. */
function internalHrefToGuard(event: MouseEvent): string | null {
  // klik kiri biasa saja; Ctrl/Cmd/Shift/Alt membuka tab/jendela baru
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;

  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(anchor instanceof HTMLAnchorElement)) return null;
  if (anchor.target && anchor.target !== "_self") return null;
  if (anchor.hasAttribute("download")) return null;
  if (anchor.getAttribute("href")?.startsWith("#")) return null;

  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  // tautan ke halaman yang sama tidak meninggalkan form
  if (url.pathname === window.location.pathname && url.search === window.location.search) return null;

  return `${url.pathname}${url.search}${url.hash}`;
}
