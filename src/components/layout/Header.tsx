"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Bell, ChevronDown, LogOut, Menu, Search } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { BrandStripe } from "./BrandStripe";

interface HeaderProps {
  /** Membuka sidebar sebagai laci; tombolnya hanya muncul di layar sempit */
  onOpenSidebar?: () => void;
}

export function Header({ onOpenSidebar }: HeaderProps) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    router.replace("/login");
    // buang halaman dashboard yang tersimpan di cache router
    router.refresh();
  }

  return (
    <header className="relative flex h-16 shrink-0 items-center gap-2 bg-primary-700 px-3 text-white sm:gap-3 sm:px-6">
      {/* Pembuka laci sidebar */}
      <button
        type="button"
        onClick={onOpenSidebar}
        aria-label="Buka menu"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white/85 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Identitas aplikasi — menggantikan brand di sidebar selama ia tersembunyi */}
      <div className="flex min-w-0 items-center gap-2 lg:hidden">
        <div className="relative h-8 w-8 shrink-0 rounded-lg bg-white">
          <Image src="/images/ptpn1.png" alt="" fill sizes="32px" className="object-contain p-1" />
        </div>
        <p className="truncate text-sm font-semibold text-white">
          SI Pengembangan SDM
        </p>
      </div>

      {/* Pencarian. Disembunyikan di layar sempit karena ruangnya sudah dipakai
          tombol menu dan identitas aplikasi. */}
      <div className="relative hidden w-full max-w-sm lg:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          placeholder="Cari pegawai, unit, pelatihan..."
          className="w-full rounded-xl border border-transparent bg-white py-2 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-secondary-300"
        />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileOpen(false);
            }}
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-white/85 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            aria-label="Notifikasi"
          >
            {/* Tanpa titik merah: belum ada sumber notifikasi, jadi titik itu
                selalu menyala padahal daftarnya kosong */}
            <Bell className="h-5 w-5" />
          </button>

          {notifOpen && (
            <>
              {/* Backdrop untuk close-on-click-outside */}
              <div
                className="fixed inset-0 z-10"
                onClick={() => setNotifOpen(false)}
              />
              {/* w-80 bisa melewati tepi layar ponsel, jadi lebarnya dibatasi
                  ruang yang benar-benar ada */}
              <div className="absolute right-0 z-20 mt-2 w-[min(20rem,calc(100vw-1.5rem))] rounded-2xl border border-slate-200 bg-white p-2 shadow-lg">
                <p className="px-3 py-2 text-sm font-semibold text-slate-700">
                  Notifikasi
                </p>
                <div className="px-3 py-6 text-center text-sm text-slate-500">
                  Belum ada notifikasi baru
                </div>
              </div>
            </>
          )}
        </div>

        {/* Profile */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2 rounded-xl py-1.5 pl-1.5 pr-2 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:pr-3"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold text-primary-800">
              {user.name.charAt(0)}
            </div>
            <div className="hidden max-w-40 text-left xl:block">
              <p className="truncate text-sm font-medium leading-tight text-white">
                {user.name}
              </p>
              <p className="truncate text-xs leading-tight text-primary-100">
                {user.officeName}
              </p>
            </div>
            <ChevronDown className="h-4 w-4 shrink-0 text-white/70" />
          </button>

          {profileOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setProfileOpen(false)}
              />
              <div className="absolute right-0 z-20 mt-2 w-[min(16rem,calc(100vw-1.5rem))] rounded-2xl border border-slate-200 bg-white p-2 shadow-lg">
                <div className="px-3 py-2">
                  <p className="truncate text-sm font-medium text-slate-700">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-slate-500">{user.email}</p>
                </div>
                <div className="my-1 h-px bg-slate-100" />
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" />
                  {loggingOut ? "Keluar..." : "Keluar"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      <BrandStripe />
    </header>
  );
}
