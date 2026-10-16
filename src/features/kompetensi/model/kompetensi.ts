/**
 * Model master kompetensi teknis.
 *
 * Satu rumpun (mis. "Plantation & Agronomy") punya banyak kompetensi. Satu
 * kompetensi punya daftar skill, knowledge, spesialisasi (opsional), dan
 * uraian perilaku untuk 6 level. Nantinya tiap jabatan menautkan beberapa
 * kompetensi beserta level yang dibutuhkan (tabel position_title_competencies).
 */
import type { BadgeTone } from "@/components/ui";
import type {
  CompetencyGroupResource,
  CompetencyPayload,
  CompetencyResource,
} from "@/types/api/competency";

/** Level 1-6 beserta labelnya; sama dengan App\Enums\CompetencyLevel. */
export const LEVEL_KOMPETENSI = [
  { level: 1, label: "Dasar" },
  { level: 2, label: "Novice" },
  { level: 3, label: "Kompeten" },
  { level: 4, label: "Mahir" },
  { level: 5, label: "Ahli" },
  { level: 6, label: "Otoritas Strategis" },
] as const;

/** Warna badge level, makin tinggi makin pekat. */
export const LEVEL_TONE: Record<number, BadgeTone> = {
  1: "slate",
  2: "blue",
  3: "emerald",
  4: "violet",
  5: "amber",
  6: "rose",
};

export interface RumpunKompetensi {
  id: string;
  nama: string;
  jumlahKompetensi: number;
}

export interface LevelKompetensi {
  level: number;
  label: string;
  uraian: string | null;
}

/** Satu baris di tabel daftar kompetensi. */
export interface Kompetensi {
  id: string;
  rumpunId: string;
  rumpun: string;
  kode: string;
  /** Nama Indonesia */
  nama: string;
  /** Nama asli bahasa Inggris */
  namaEn: string | null;
  definisi: string | null;
  jumlahSkill: number;
  jumlahKnowledge: number;
}

export interface KompetensiDetail extends Kompetensi {
  skill: string[];
  knowledge: string[];
  spesialisasi: string[];
  /** Selalu 6 butir, level 1-6 */
  level: LevelKompetensi[];
}

export function toRumpun(resource: CompetencyGroupResource): RumpunKompetensi {
  return {
    id: String(resource.id),
    nama: resource.name,
    jumlahKompetensi: resource.competencies_count,
  };
}

export function toKompetensi(resource: CompetencyResource): Kompetensi {
  return {
    id: String(resource.id),
    rumpunId: String(resource.competency_group_id),
    rumpun: resource.group.name,
    kode: resource.code,
    nama: resource.name,
    namaEn: resource.name_en,
    definisi: resource.definition,
    jumlahSkill: resource.skills_count ?? resource.skills?.length ?? 0,
    jumlahKnowledge: resource.knowledge_count ?? resource.knowledge?.length ?? 0,
  };
}

export function toKompetensiDetail(resource: CompetencyResource): KompetensiDetail {
  return {
    ...toKompetensi(resource),
    skill: resource.skills ?? [],
    knowledge: resource.knowledge ?? [],
    spesialisasi: resource.specializations ?? [],
    level: LEVEL_KOMPETENSI.map(({ level, label }) => ({
      level,
      label,
      uraian: resource.levels?.find((row) => row.level === level)?.description ?? null,
    })),
  };
}

/* -------------------------------------------------------------------------- */
/* Form tambah/ubah                                                            */
/* -------------------------------------------------------------------------- */

export interface KompetensiFormValues {
  rumpunId: string;
  kode: string;
  nama: string;
  namaEn: string;
  definisi: string;
  skill: string[];
  knowledge: string[];
  spesialisasi: string[];
  /** Uraian level 1-6, indeks 0 = level 1 */
  uraianLevel: string[];
}

export const emptyKompetensiForm: KompetensiFormValues = {
  rumpunId: "",
  kode: "",
  nama: "",
  namaEn: "",
  definisi: "",
  skill: [],
  knowledge: [],
  spesialisasi: [],
  uraianLevel: LEVEL_KOMPETENSI.map(() => ""),
};

export function toKompetensiFormValues(data: KompetensiDetail): KompetensiFormValues {
  return {
    rumpunId: data.rumpunId,
    kode: data.kode,
    nama: data.nama,
    namaEn: data.namaEn ?? "",
    definisi: data.definisi ?? "",
    skill: data.skill,
    knowledge: data.knowledge,
    spesialisasi: data.spesialisasi,
    uraianLevel: data.level.map((row) => row.uraian ?? ""),
  };
}

const orNull = (value: string) => value.trim() || null;

/** Isian form -> body POST/PUT /api/competencies. */
export function toKompetensiPayload(form: KompetensiFormValues): CompetencyPayload {
  return {
    competency_group_id: Number(form.rumpunId),
    code: form.kode.trim(),
    name: form.nama.trim(),
    name_en: orNull(form.namaEn),
    definition: orNull(form.definisi),
    skills: form.skill,
    knowledge: form.knowledge,
    specializations: form.spesialisasi,
    level_descriptions: form.uraianLevel.map(orNull),
  };
}
