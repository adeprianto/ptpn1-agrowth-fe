"use client";

import { useState, type ReactNode } from "react";
import { UnsavedChangesProvider } from "@/components/shared/UnsavedChangesProvider";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { Footer } from "./Footer";

/**
 * Kerangka halaman setelah login: sidebar, header, isi, footer.
 *
 * Di layar lebar (lg ke atas) sidebar-nya menetap di kiri. Di layar sempit
 * sidebar berubah jadi laci yang menutupi halaman dan dibuka lewat tombol
 * garis tiga di header — kalau tidak, 256px lebar sidebar akan memakan
 * sebagian besar layar ponsel dan menyisakan ruang yang tidak terpakai.
 *
 * Statusnya dipegang di sini karena dua anaknya sama-sama membutuhkannya:
 * Header yang membukanya, Sidebar yang menutupnya.
 */
export function MainLayout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    // h-dvh, bukan h-screen: di browser ponsel `vh` tidak ikut menyusut saat
    // bilah alamatnya muncul, jadi footer bisa tertutup bilah itu.
    // UnsavedChangesProvider membungkus sidebar & header juga, karena menu
    // dan breadcrumb di sana termasuk tautan yang dijaga form belum disimpan
    <UnsavedChangesProvider>
      <div className="flex h-dvh bg-slate-50">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="flex min-w-0 flex-1 flex-col">
          <Header onOpenSidebar={() => setSidebarOpen(true)} />
          {/* Footer ikut tergulir bersama isi halaman, bukan menempel di bawah
              layar: di ponsel footer yang menempel memakan ruang dan menutupi
              isi. `flex-1` pada <main> menjaga footer tetap di dasar layar
              saat isi halaman pendek. */}
          {/* relative: elemen absolute di konten (mis. caption sr-only tabel) ikut terpotong di sini, tidak memanjangkan halaman */}
          <div id="main-scroll" className="relative flex flex-1 flex-col overflow-y-auto">
            <main className="flex-1 p-4 sm:p-6">{children}</main>
            <Footer />
          </div>
        </div>
      </div>
    </UnsavedChangesProvider>
  );
}
