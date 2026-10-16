/**
 * Kontrak kawat master kompetensi — bentuknya persis seperti yang dikirim
 * backend (snake_case). Bentuk yang dipakai komponen ada di
 * `src/features/kompetensi/model/kompetensi.ts`.
 */

/** app/Http/Resources/CompetencyGroupResource.php — GET /competency-groups */
export interface CompetencyGroupResource {
  id: number;
  /** Rumpun, mis. "Plantation & Agronomy" */
  name: string;
  competencies_count: number;
}

/** app/Enums/CompetencyLevel.php — level 1 (Dasar) s/d 6 (Otoritas Strategis) */
export type CompetencyLevelValue = 1 | 2 | 3 | 4 | 5 | 6;

export interface CompetencyLevelResource {
  level: CompetencyLevelValue;
  label: string;
  /** Uraian perilaku di level ini; null kalau belum diisi */
  description: string | null;
}

/** app/Http/Resources/CompetencyResource.php */
export interface CompetencyResource {
  id: number;
  competency_group_id: number;
  group: { id: number; name: string };
  /** mis. "TC-AGR-01"; unik di dalam rumpunnya */
  code: string;
  /** Nama Indonesia, mis. "Manajemen Pembibitan" */
  name: string;
  /** Nama asli, mis. "Nursery Management" */
  name_en: string | null;
  definition: string | null;
  /** Hanya ikut di daftar (GET /competencies) */
  skills_count?: number;
  knowledge_count?: number;
  /** Hanya ikut di detail (GET /competencies/{id}) */
  skills?: string[];
  knowledge?: string[];
  specializations?: string[];
  /** Hanya ikut di detail; selalu 6 butir berurutan level 1-6 */
  levels?: CompetencyLevelResource[];
}

/**
 * app/Http/Requests/Competency/StoreCompetencyRequest.php
 *
 * Daftar skill/knowledge/spesialisasi dikirim utuh dan menggantikan yang
 * lama. `level_descriptions` selalu 6 butir, indeks 0 = level 1.
 */
export interface CompetencyPayload {
  competency_group_id: number;
  code: string;
  name: string;
  name_en: string | null;
  definition: string | null;
  skills: string[];
  knowledge: string[];
  specializations: string[];
  level_descriptions: (string | null)[];
}
