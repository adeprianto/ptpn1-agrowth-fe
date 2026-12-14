"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { navigationConfig } from "@/config/navigation";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "cn";
import type { Role } from "@/types/auth";

const roleLabel: Record<Role, string> = {
  HO: "Head Office",
  REGIONAL: "Regional",
  UNIT: "Unit",
};

interface SidebarProps {
  /** Hanya berlaku di layar sempit, tempat sidebar jadi laci */
  open?: boolean;
  onClose?: () => void;
}

export function Sidebar({ open = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  // navigationConfig sekarang berbentuk NavGroup[], jadi filter role
  // harus dilakukan di dalam masing-masing grup (bukan langsung di
  // level atas seperti sebelumnya).
  // Grup yang semua item-nya ke-filter habis (misalnya user role UNIT
  // tapi grup itu isinya cuma item khusus HO) otomatis disembunyikan
  // lewat .filter(group => group.items.length > 0) di bawah.
  const groups = navigationConfig
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          user.isAdmin || (!item.adminOnly && item.roles.includes(user.role)),
      ),
    }))
    .filter((group) => group.items.length > 0);

  // Semua halaman diawali /dashboard, jadi menu Dashboard hanya aktif di
  // /dashboard itu sendiri; menu lain ikut aktif di sub-halamannya (mis.
  // /dashboard/pegawai/123). Bila dua menu cocok (Anggaran RKAP dan
  // Konsolidasi di bawahnya), yang href-nya paling panjang yang aktif.
  const cocok = (href: string) =>
    href === "/dashboard"
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);
  const activeHref = groups
    .flatMap((group) => group.items.map((item) => item.href))
    .filter(cocok)
    .sort((a, b) => b.length - a.length)[0];

  return (
    <>
      {/* Area gelap di belakang laci — hanya ada saat lacinya terbuka */}
      {open && (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
        />
      )}

      <aside
        className={cn(
          // tata letak
          "flex shrink-0 flex-col",
          // tampilan — terang dan senada halaman; hijau merek hanya pada
          // menu yang aktif, supaya perhatian jatuh ke isi halaman
          "border-r border-slate-200 bg-white text-slate-700",
          // gerak
          "transition-transform duration-200 ease-out",
          // ponsel & tablet — laci yang melayang di atas halaman
          "fixed inset-y-0 left-0 z-40 w-72",
          open ? "translate-x-0" : "-translate-x-full",
          // lg ke atas — kembali jadi kolom biasa yang selalu terlihat
          "lg:static lg:z-auto lg:w-64 lg:translate-x-0",
        )}
      >
        {/* Brand */}
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 px-5">
          <div className="relative h-9 w-9 shrink-0 rounded-lg border border-slate-200 bg-white">
            <Image
              src="/images/ptpn1.png"
              alt=""
              fill
              sizes="36px"
              priority
              className="object-contain p-1.5"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold leading-tight text-slate-900">
              SI Pengembangan SDM
            </p>
            <p className="text-xs text-slate-500">PTPN1</p>
          </div>

          {/* Penutup laci; di layar lebar sidebar memang selalu terbuka */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu"
            className="-mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav, sekarang dikelompokkan per grup */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {groups.map((group) => (
            <div key={group.label}>
              {/* Label grup, misal "Overview", "SDM", "Kompetensi" */}
              <p className="px-3 pb-1.5 text-xs font-medium text-slate-500">
                {group.label}
              </p>

              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = item.href === activeHref;
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      // menutup laci begitu pindah halaman; di layar lebar
                      // tidak ada efeknya karena lacinya memang tidak dipakai
                      onClick={onClose}
                      className={cn(
                        // tata letak
                        "group flex items-center gap-3",
                        // tampilan
                        "rounded-lg px-3 py-2",
                        // teks
                        "text-sm",
                        // gerak
                        "transition-colors",
                        // interaksi
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40",
                        // keadaan
                        isActive
                          ? "bg-primary-100 font-medium text-primary-900"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                      )}
                      aria-current={isActive ? "page" : undefined}
                    >
                      <Icon
                        className={cn(
                          // ukuran
                          "h-4 w-4 shrink-0",
                          // keadaan
                          isActive
                            ? "text-primary-600"
                            : "text-slate-500 group-hover:text-slate-600",
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Role tier badge */}
        <div className="border-t border-slate-200 px-5 py-4">
          <p className="text-xs text-slate-500">Level Akses</p>
          <p className="text-sm font-medium text-slate-900">
            {user.isAdmin
              ? `Admin . ${roleLabel[user.role]}`
              : roleLabel[user.role]}
          </p>
          <p className="truncate text-xs text-slate-500">{user.officeName}</p>
        </div>
      </aside>
    </>
  );
}
