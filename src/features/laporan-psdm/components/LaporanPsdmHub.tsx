"use client";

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

/** Ikon, warna, dan keterangan kartu tiap kategori (key = slug). */
const TAMPILAN_KATEGORI: Record<string, { icon: LucideIcon; desc: string; colorClass: string }> = {
  "bod-boc": {
    icon: Crown,
    desc: "Pengembangan untuk jajaran Direksi dan Dewan Komisaris.",
    colorClass: "bg-secondary-100 text-secondary-700",
  },
  "agro-wallet": {
    icon: Wallet,
    desc: "Program pembelajaran yang dibiayai lewat Agro Wallet karyawan.",
    colorClass: "bg-primary-100 text-primary-700",
  },
  "iht-public-training": {
    icon: Building2,
    desc: "In House Training dan pelatihan publik yang diikuti karyawan.",
    colorClass: "bg-tertiary-100 text-tertiary-700",
  },
  "sertifikasi-jabatan": {
    icon: Award,
    desc: "Sertifikasi kompetensi untuk kebutuhan jabatan.",
    colorClass: "bg-primary-100 text-primary-700",
  },
  "study-banding": {
    icon: Plane,
    desc: "Kunjungan benchmarking ke perusahaan atau lembaga lain.",
    colorClass: "bg-tertiary-100 text-tertiary-700",
  },
  "pendidikan-lanjutan": {
    icon: GraduationCap,
    desc: "Tugas belajar dan pendidikan formal jenjang lanjutan.",
    colorClass: "bg-secondary-100 text-secondary-700",
  },
};

const FALLBACK_TAMPILAN = {
  icon: BookOpenCheck,
  desc: "Laporan realisasi kategori PSDM ini.",
  colorClass: "bg-slate-200 text-slate-700",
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

  /** Kategori tanpa laporan tetap tampil dengan angka 0. */
  const stat = (ringkasan: RingkasanKategori | undefined) => {
    if (error) return "-";
    if (!data) return "…";
    const { jumlahLaporan = 0, totalBiaya = 0 } = ringkasan ?? {};
    return `${formatNumber(jumlahLaporan)} Laporan · ${formatRupiah(totalBiaya)}`;
  };

  return (
    <div className="space-y-5">
      <Breadcrumb items={[{ label: "Dashboard", href: "/dashboard" }, { label: PSDM_HUB.title }]} />

      <PageHeader
        title={PSDM_HUB.title}
        description="Pilih kategori untuk mencatat dan melihat laporan realisasinya, atau buka konsolidasi semua kategori."
      />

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
        Laporan dikelompokkan menurut kategori pembiayaannya. Angka pada kartu adalah jumlah
        laporan dan total biaya yang bisa dilihat akun ini. Kursus Jabatan (PLDP) dicatat di halaman PLDP;
        laporan lama berjenis itu hanya tampil di Semua Kategori.
      </p>
    </div>
  );
}
