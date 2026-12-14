/**
 * DATA DUMMY konsolidasi Program Budaya — hanya untuk Fase 1 (tampilan).
 * Dihapus di Fase 2 setelah `getKonsolidasiBudaya` memanggil
 * GET /api/culture-activities/consolidation.
 *
 * Bentuk keluarannya sama persis dengan respons backend (`CultureConsolidation`),
 * jadi komponen tidak perlu diubah saat disambung ke API.
 *
 * Laporan dibuat acak tapi tetap (seed = tahun + program), lalu dihitung
 * sungguhan dengan Set — jadi karyawan unik, subtotal kelompok, dan total
 * berperilaku seperti data asli (karyawan unik total <= jumlah per baris).
 */
import type {
  CultureConsolidation,
  CultureConsolidationFigures,
} from "@/types/api/budaya";
import type { EntityType } from "@/types/api/entity";
import {
  KELOMPOK_PROGRAM,
  type FilterKonsolidasiBudaya,
  type KelompokProgram,
  type ProgramBudaya,
} from "./budaya";

interface EntityDummy {
  id: number;
  name: string;
  type: EntityType;
  /** Besar kumpulan karyawan yang bisa jadi peserta */
  karyawan: number;
  /** Peluang entity ini melaporkan satu kegiatan */
  peluangLapor: number;
}

// Regional 4 sudah dilebur ke Regional 5, Regional 6 tidak dipakai lagi.
// Regional 8 sengaja jarang melapor supaya baris "-" ikut terlihat.
const ENTITY_DUMMY: EntityDummy[] = [
  {
    id: 1,
    name: "Head Office",
    type: "HEAD_OFFICE",
    karyawan: 320,
    peluangLapor: 0.95,
  },
  {
    id: 2,
    name: "Regional 1",
    type: "REGIONAL",
    karyawan: 1400,
    peluangLapor: 0.85,
  },
  {
    id: 3,
    name: "Regional 2",
    type: "REGIONAL",
    karyawan: 1100,
    peluangLapor: 0.75,
  },
  {
    id: 4,
    name: "Regional 3",
    type: "REGIONAL",
    karyawan: 900,
    peluangLapor: 0.7,
  },
  {
    id: 6,
    name: "Regional 5",
    type: "REGIONAL",
    karyawan: 1600,
    peluangLapor: 0.8,
  },
  {
    id: 8,
    name: "Regional 7",
    type: "REGIONAL",
    karyawan: 1000,
    peluangLapor: 0.55,
  },
  {
    id: 9,
    name: "Regional 8",
    type: "REGIONAL",
    karyawan: 700,
    peluangLapor: 0.12,
  },
];

/** Dipakai bila tahun yang dipilih belum punya program di master */
const PROGRAM_BAWAAN: [string, KelompokProgram][] = [
  ["Culture Booster", "utama"],
  ["Go-Digi", "utama"],
  ["Sadari", "utama"],
  ["Ngopi", "utama"],
  ["ICON", "utama"],
  ["Well-being Fisik", "well_being"],
  ["Well-being Psikologis", "well_being"],
  ["Well-being Financial", "well_being"],
  ["Participatory", "participatory"],
];

interface ProgramDummy {
  id: number;
  name: string;
  kelompok: KelompokProgram;
}

interface LaporanDummy {
  kegiatanId: string;
  programId: number;
  kelompok: KelompokProgram;
  /** Bulan `start_date` kegiatan */
  bulan: number;
  entityId: number;
  pesertaIds: number[];
  jamPerPeserta: number;
  biaya: number;
}

/** PRNG mulberry32: angka 0–1 yang selalu sama untuk seed yang sama */
function pembangkitAcak(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let r = Math.imul(state ^ (state >>> 15), 1 | state);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function hashTeks(teks: string): number {
  let hash = 2166136261;
  for (let i = 0; i < teks.length; i++) {
    hash ^= teks.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const labelKelompok = (kelompok: KelompokProgram) =>
  KELOMPOK_PROGRAM.find((item) => item.value === kelompok)?.label ?? kelompok;

function daftarProgramDummy(
  tahun: number,
  programs: ProgramBudaya[],
): ProgramDummy[] {
  const programTahunIni = programs.filter((program) => program.tahun === tahun);

  if (programTahunIni.length > 0) {
    return programTahunIni.map((program) => ({
      id: Number(program.id),
      name: program.nama,
      kelompok: program.kelompok,
    }));
  }

  return PROGRAM_BAWAAN.map(([name, kelompok], index) => ({
    id: tahun * 100 + index + 1,
    name,
    kelompok,
  }));
}

function laporanProgram(tahun: number, program: ProgramDummy): LaporanDummy[] {
  const acak = pembangkitAcak(
    hashTeks(`${tahun}-${program.id}-${program.name}`),
  );
  const hasil: LaporanDummy[] = [];

  for (let bulan = 1; bulan <= 12; bulan++) {
    const jumlahKegiatan =
      program.kelompok === "utama"
        ? acak() < 0.8
          ? 1
          : 0
        : program.kelompok === "well_being"
          ? acak() < 0.5
            ? 1
            : 0
          : Math.floor(acak() * 3);

    for (let urutan = 0; urutan < jumlahKegiatan; urutan++) {
      const kegiatanId = `${program.id}-${bulan}-${urutan}`;
      const jamPerPeserta = [2, 3, 4, 8][Math.floor(acak() * 4)];
      const daring = acak() < 0.45;

      for (const entity of ENTITY_DUMMY) {
        if (acak() > entity.peluangLapor) continue;

        const target =
          10 + Math.floor(acak() * (entity.type === "HEAD_OFFICE" ? 60 : 140));
        const pesertaIds = new Set<number>();
        while (pesertaIds.size < Math.min(target, entity.karyawan)) {
          pesertaIds.add(
            entity.id * 100_000 + Math.floor(acak() * entity.karyawan),
          );
        }

        hasil.push({
          kegiatanId,
          programId: program.id,
          kelompok: program.kelompok,
          bulan,
          entityId: entity.id,
          pesertaIds: [...pesertaIds],
          jamPerPeserta,
          // kegiatan daring (Zoom) umumnya tanpa biaya
          biaya: daring
            ? 0
            : Math.round((1_500_000 + acak() * 20_000_000) / 50_000) * 50_000,
        });
      }
    }
  }

  return hasil;
}

function hitung(laporan: LaporanDummy[]): CultureConsolidationFigures {
  const kegiatan = new Set<string>();
  const karyawan = new Set<number>();
  let peserta = 0;
  let jam = 0;
  let biaya = 0;

  for (const item of laporan) {
    kegiatan.add(item.kegiatanId);
    item.pesertaIds.forEach((id) => karyawan.add(id));
    peserta += item.pesertaIds.length;
    jam += item.jamPerPeserta * item.pesertaIds.length;
    biaya += item.biaya;
  }

  return {
    total_activities: kegiatan.size,
    total_reports: laporan.length,
    total_participants: peserta,
    unique_employees: karyawan.size,
    total_learning_hours: jam,
    total_cost: biaya,
  };
}

/**
 * @param programs master program (data asli) supaya nama dan tautan program
 *   cocok dengan halaman daftar program.
 */
export function buatKonsolidasiDummy(
  filter: FilterKonsolidasiBudaya,
  programs: ProgramBudaya[],
): CultureConsolidation {
  const daftarProgram = daftarProgramDummy(filter.tahun, programs).filter(
    (program) => !filter.kelompok || program.kelompok === filter.kelompok,
  );
  const laporan = daftarProgram
    .flatMap((program) => laporanProgram(filter.tahun, program))
    .filter(
      (item) =>
        item.bulan >= filter.bulanDari && item.bulan <= filter.bulanSampai,
    );

  return {
    filters: {
      year: filter.tahun,
      month_from: filter.bulanDari,
      month_to: filter.bulanSampai,
      program_group: filter.kelompok,
    },
    totals: hitung(laporan),
    by_entity: ENTITY_DUMMY.map((entity) => ({
      entity: { id: entity.id, name: entity.name, type: entity.type },
      ...hitung(laporan.filter((item) => item.entityId === entity.id)),
    })),
    by_group: KELOMPOK_PROGRAM.filter(
      (kelompok) => !filter.kelompok || kelompok.value === filter.kelompok,
    ).map((kelompok) => ({
      program_group: { value: kelompok.value, label: kelompok.label },
      ...hitung(laporan.filter((item) => item.kelompok === kelompok.value)),
    })),
    by_program: daftarProgram.map((program) => ({
      program: {
        id: program.id,
        name: program.name,
        program_group: {
          value: program.kelompok,
          label: labelKelompok(program.kelompok),
        },
      },
      ...hitung(laporan.filter((item) => item.programId === program.id)),
    })),
  };
}

/** Jeda pura-pura supaya status memuat ikut terlihat; batal bila request diganti */
export function jedaDummy(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}
