"use client";

import Link from "next/link";
import {
  Award,
  BookOpenCheck,
  Building2,
  Crown,
  GraduationCap,
  Layers,
  Plane,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { HubCard } from "@/components/shared/HubCard";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatNumber, formatRupiah } from "@/lib/format";
import { getRingkasanPerKategori, type RingkasanKategori } from "../api/laporan";
import {
  KATEGORI_PSDM,
  LAPORAN_PSDM_SEMUA,
  laporanSectionFor,
  PSDM_HUB,
  type LaporanSection,
} from "../model/section";

/**
 * Ikon, keterangan, dan warna kartu tiap kategori (key = slug). Tiap kategori
 * punya warna sendiri yang tidak dipakai kategori lain, supaya kartu tidak
 * terbaca sebagai satu kelompok yang sama. Kartu Semua Kategori berwarna penuh
 * sebagai satu-satunya titik fokus.
 */
const TAMPILAN_KATEGORI: Record<string, { icon: LucideIcon; desc: string; colorClass: string }> = {
  "bod-boc": {
    icon: Crown,
    desc: "Pengembangan untuk jajaran Direksi dan Dewan Komisaris.",
    colorClass: "bg-tertiary-100 text-tertiary-700",
  },
  "agro-wallet": {
    icon: Wallet,
    desc: "Program pembelajaran yang dibiayai lewat Agro Wallet karyawan.",
    colorClass: "bg-primary-100 text-primary-700",
  },
  "iht-public-training": {
    icon: Building2,
    desc: "In House Training dan pelatihan publik yang diikuti karyawan.",
    colorClass: "bg-violet-100 text-violet-700",
  },
  "sertifikasi-jabatan": {
    icon: Award,
    desc: "Sertifikasi kompetensi untuk kebutuhan jabatan.",
    colorClass: "bg-secondary-100 text-secondary-700",
  },
  "study-banding": {
    icon: Plane,
    desc: "Kunjungan benchmarking ke perusahaan atau lembaga lain.",
    colorClass: "bg-cyan-100 text-cyan-700",
  },
  "pendidikan-lanjutan": {
    icon: GraduationCap,
    desc: "Tugas belajar dan pendidikan formal jenjang lanjutan.",
    colorClass: "bg-rose-100 text-rose-700",
  },
};

const FALLBACK_TAMPILAN = {
  icon: BookOpenCheck,
  desc: "Laporan realisasi kategori PSDM ini.",
  colorClass: "bg-slate-100 text-slate-700",
};

const SECTIONS_KATEGORI = KATEGORI_PSDM.map((kategori) => ({
  kategori,
  section: laporanSectionFor(kategori.slug) as LaporanSection,
}));

/**
 * Halaman awal Laporan Realisasi PSDM: pilih kategori dulu, baru masuk ke
 * daftar pelatihan kategori itu. Pola yang sama dengan hub Organisasi. Kartu
 * "Semua Kategori" membuka halaman konsolidasi.
 */
export function LaporanPsdmHub() {
  // angka seluruh kartu dalam satu permintaan
  const { data, error } = useAsyncData((signal) =>
    getRingkasanPerKategori(LAPORAN_PSDM_SEMUA, signal),
  );

  /** null = masih dimuat; kategori tanpa laporan tetap tampil dengan angka 0. */
  const stat = (ringkasan: RingkasanKategori | undefined) => {
    if (error) return "Angka tidak tersedia";
    if (!data) return null;
    const { jumlahLaporan = 0, totalBiaya = 0 } = ringkasan ?? {};
    return `${formatNumber(jumlahLaporan)} Laporan · ${formatRupiah(totalBiaya)}`;
  };

  return (
    <div className="space-y-5">
      <Breadcrumb items={[{ label: "Dashboard", href: "/dashboard" }, { label: PSDM_HUB.title }]} />

      <PageHeader
        title={PSDM_HUB.title}
        description="Pilih kategori pembiayaan untuk mencatat dan melihat laporan realisasinya. Angka di kartu adalah jumlah laporan dan total biaya yang bisa dilihat akun ini."
      />

      {error && <Alert tone="error">Gagal memuat angka per kategori: {error}</Alert>}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <HubCard
          href={LAPORAN_PSDM_SEMUA.basePath}
          icon={Layers}
          title={LAPORAN_PSDM_SEMUA.title}
          desc="Konsolidasi laporan seluruh kategori PSDM dalam satu tabel, untuk melihat realisasi secara keseluruhan."
          stat={stat(data?.untuk(LAPORAN_PSDM_SEMUA))}
          colorClass="bg-primary-700 text-white"
        />

        {SECTIONS_KATEGORI.map(({ kategori, section }) => {
          const tampilan = TAMPILAN_KATEGORI[kategori.slug] ?? FALLBACK_TAMPILAN;

          return (
            <HubCard
              key={kategori.slug}
              href={section.basePath}
              icon={tampilan.icon}
              title={section.title}
              desc={tampilan.desc}
              stat={stat(data?.untuk(section))}
              colorClass={tampilan.colorClass}
            />
          );
        })}
      </div>

      <p className="text-xs text-slate-500">
        Kursus Jabatan (PLDP) dicatat di{" "}
        <Link href="/dashboard/pldp" className="font-medium text-primary-800 underline underline-offset-2">
          halaman PLDP
        </Link>
        . Laporan lama berjenis itu hanya tampil di Semua Kategori.
      </p>
    </div>
  );
}
