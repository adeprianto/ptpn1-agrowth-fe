/**
 * Halaman laporan realisasi (training-realizations): judul, saringan jenis
 * pengembangan SDM, kategori RKAP, dan sedikit isian form. Komponen laporan
 * menerima `LaporanSection` di bawah ini untuk menentukannya.
 *
 * Laporan PSDM dibagi per kategori RKAP (lihat KATEGORI_PSDM), ditambah satu
 * halaman konsolidasi yang mencakup semua kategori. Semua halaman itu ada di
 * bawah hub /dashboard/laporan-psdm.
 *
 * Program Budaya sudah punya modul dan tabel sendiri (kegiatan -> laporan per
 * entity, lihat src/features/program-budaya), jadi pelatihan berjenis Program
 * Budaya tidak lagi ditampilkan di sini maupun dialihkan ke halaman lain.
 */
import type { BreadcrumbItem } from "@/components/shared/Breadcrumb";
import type { JenisPsdm } from "@/features/program-pelatihan/model/pelatihan";
import type { JenisBiayaPelatihan } from "./laporan";

/** Hub PSDM: pintu masuk halaman konsolidasi dan tiap kategori. */
export const PSDM_HUB = {
  href: "/dashboard/laporan-psdm",
  title: "Laporan Realisasi PSDM",
};

export interface LaporanSection {
  /** Awal URL seluruh halaman bagian ini */
  basePath: string;
  /** Judul halaman daftar, sekaligus label breadcrumb-nya */
  title: string;
  /** Judul form/detail, mis. "Laporan Realisasi Pengembangan SDM" */
  reportTitle: string;
  /**
   * Saringan jenis pengembangan SDM pelatihannya (kategori pembelajaran) yang
   * diteruskan ke backend. Hanya untuk membuang Program Budaya; pengelompokan
   * halaman kategori memakai `kategoriRkap`.
   */
  jenisPsdm: { only?: JenisPsdm[]; except?: JenisPsdm[] };
  /**
   * Kode financing (kategori RKAP) halaman ini, mis. "PSDM-AGROWALLET":
   * laporan disaring menurut financing laporannya, dan laporan baru (form
   * maupun upload) otomatis memakai financing ini. Kosong = halaman
   * konsolidasi, hanya untuk melihat (tidak bisa menambah laporan).
   */
  kategoriRkap?: string;
  /** Perbedaan isian form laporan */
  form: {
    /** Jenis biaya dikunci ke nilai ini; tanpa nilai = user memilih sendiri */
    jenisBiaya?: JenisBiayaPelatihan;
    /** Tampilkan tab "Acak per Level" untuk memilih peserta */
    pesertaAcak: boolean;
  };
}

export interface KategoriPsdm {
  /** Potongan URL, mis. /dashboard/laporan-psdm/agro-wallet */
  slug: string;
  /** Kode kategori RKAP di backend (RkapCategories) */
  kode: string;
  nama: string;
}

/**
 * Kategori RKAP PSDM yang dicatat lewat laporan PSDM (input_mode
 * training_selected). Kursus Jabatan (PLDP) punya halamannya sendiri, dan
 * Biaya Perjalanan Dinas adalah turunan dari laporan, bukan kategori pilihan.
 *
 * Halaman dikelompokkan menurut financing laporannya (`rkap_category_id`,
 * ditentukan halaman tempat laporan dibuat), bukan program atau kategori
 * pembelajarannya: program tidak punya financing, jadi satu program bisa
 * muncul di beberapa halaman, mis. AIMS untuk peserta BOD/BOC di halaman
 * BOD & BOC dan AIMS untuk peserta lain di halaman IHT.
 */
export const KATEGORI_PSDM: KategoriPsdm[] = [
  { slug: "bod-boc", kode: "PSDM-BODBOC", nama: "Pengembangan BOD & BOC" },
  { slug: "agro-wallet", kode: "PSDM-AGROWALLET", nama: "Agro Wallet" },
  { slug: "iht-public-training", kode: "PSDM-IHT", nama: "IHT dan Public Training" },
  { slug: "sertifikasi-jabatan", kode: "PSDM-SERTIFIKASI", nama: "Sertifikasi Jabatan" },
  { slug: "study-banding", kode: "PSDM-BENCHMARKING", nama: "Program Study Banding" },
  { slug: "pendidikan-lanjutan", kode: "PSDM-LANJUTAN", nama: "Program Pendidikan Lanjutan" },
];

/** Potongan URL halaman konsolidasi (semua kategori). */
export const SLUG_SEMUA_KATEGORI = "semua";

/**
 * Halaman detail satu laporan dari kode kategori RKAP-nya; kategori di luar
 * PSDM (mis. data lama) dibuka lewat halaman konsolidasi.
 */
export function laporanPsdmHref(id: number | string, kodeKategori: string | null | undefined): string {
  const slug = KATEGORI_PSDM.find((kategori) => kategori.kode === kodeKategori)?.slug ?? SLUG_SEMUA_KATEGORI;

  return `${PSDM_HUB.href}/${slug}/${id}`;
}

const BASE_SECTION = {
  jenisPsdm: {},
  form: { pesertaAcak: false },
} satisfies Pick<LaporanSection, "jenisPsdm" | "form">;

/** Halaman konsolidasi: laporan PSDM semua kategori. */
export const LAPORAN_PSDM_SEMUA: LaporanSection = {
  ...BASE_SECTION,
  basePath: `${PSDM_HUB.href}/${SLUG_SEMUA_KATEGORI}`,
  title: "Semua Kategori PSDM",
  reportTitle: "Laporan Realisasi Pengembangan SDM",
};

/** Section untuk potongan URL `slug`; null kalau kategorinya tidak dikenal. */
export function laporanSectionFor(slug: string): LaporanSection | null {
  if (slug === SLUG_SEMUA_KATEGORI) return LAPORAN_PSDM_SEMUA;

  const kategori = KATEGORI_PSDM.find((item) => item.slug === slug);
  if (!kategori) return null;

  return {
    ...BASE_SECTION,
    basePath: `${PSDM_HUB.href}/${kategori.slug}`,
    title: kategori.nama,
    reportTitle: `Laporan Realisasi ${kategori.nama}`,
    kategoriRkap: kategori.kode,
  };
}

/** Breadcrumb sampai halaman daftar section ini (Dashboard / PSDM / kategori). */
export function sectionBreadcrumb(section: LaporanSection): BreadcrumbItem[] {
  return [
    { label: "Dashboard", href: "/dashboard" },
    { label: PSDM_HUB.title, href: PSDM_HUB.href },
    { label: section.title, href: section.basePath },
  ];
}
