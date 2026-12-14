import type { AnggaranDatum } from "@/components/shared/AnggaranPengembanganChart";
import type { PengajuanStatus } from "@/components/shared/PengajuanPelatihanList";

export interface PendingValidationRow {
  id: string;
  namaPelatihan: string;
  namaUnit: string;
  /** Sudah diformat, mis. "12 Agustus 2026" */
  tanggalDiajukan: string;
  status: PengajuanStatus;
}

// DUMMY DATA — nanti diganti hasil GET /api/v1/organisasi/regional/{id}/validasi-pending
export const pendingValidationRows: PendingValidationRow[] = [
  {
    id: "1",
    namaPelatihan: "Pelatihan K3 Perkebunan",
    namaUnit: "Kebun Sei Lakitan",
    tanggalDiajukan: "12 Agustus 2026",
    status: "diajukan",
  },
  {
    id: "2",
    namaPelatihan: "Manajemen Mutu Pengolahan",
    namaUnit: "Kebun Sei Lakitan",
    tanggalDiajukan: "10 Agustus 2026",
    status: "menunggu_approval",
  },
  {
    id: "3",
    namaPelatihan: "Pelatihan Keselamatan Kerja",
    namaUnit: "Pabrik Tebenan",
    tanggalDiajukan: "4 Agustus 2026",
    status: "diteruskan_ho",
  },
  {
    id: "4",
    namaPelatihan: "Sertifikasi Operator Mesin",
    namaUnit: "Pabrik Subar Eji",
    tanggalDiajukan: "18 Juli 2026",
    status: "ditolak",
  },
  {
    id: "5",
    namaPelatihan: "Pelatihan Kepemimpinan",
    namaUnit: "Kebun Tebenan",
    tanggalDiajukan: "18 Juli 2026",
    status: "disetujui",
  },
];

// DUMMY DATA — nanti diganti hasil GET /api/v1/organisasi/regional/{id}/anggaran
export const anggaranPengembanganRows: AnggaranDatum[] = [
  { bulan: "Jan", rencana: 350, realisasi: 180 },
  { bulan: "Feb", rencana: 540, realisasi: 260 },
  { bulan: "Mar", rencana: 190, realisasi: 560 },
  { bulan: "Apr", rencana: 340, realisasi: 190 },
  { bulan: "Mei", rencana: 540, realisasi: 410 },
  { bulan: "Jun", rencana: 580, realisasi: 420 },
  { bulan: "Jul", rencana: 780, realisasi: 500 },
  { bulan: "Agu", rencana: 310, realisasi: 150 },
  { bulan: "Sep", rencana: 540, realisasi: 990 },
  { bulan: "Okt", rencana: 780, realisasi: 260 },
  { bulan: "Nov", rencana: 580, realisasi: 680 },
  { bulan: "Des", rencana: 640, realisasi: 380 },
];
