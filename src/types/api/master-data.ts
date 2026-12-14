/**
 * Master data sederhana yang bentuknya seragam (id + code + name):
 * business-types, operational-categories, organization-types, job-functions.
 */
export interface MasterRef {
  id: number;
  code: string;
  name: string;
  /** Hanya job group & job function: nama padanannya di SAP */
  name_sap?: string | null;
}

/** app/Http/Resources/PositionTitleResource.php */
export interface PositionTitleResource {
  id: number;
  code: string;
  name: string;
  name_sap: string | null;
  level_bod: { value: number; label: string } | null;
  job_group?: MasterRef | null;
  job_function?: MasterRef | null;
  /** Hanya di detail (GET /position-titles/{id}) */
  employees_count?: number;
  created_at: string;
  updated_at: string;
}

/** Body POST/PUT /position-titles */
export interface PositionTitlePayload {
  code: string;
  name: string;
  name_sap: string | null;
  level_bod: number | null;
  job_group_id: number | null;
  job_function_id: number | null;
}

/** GET /position-titles/summary */
export interface PositionTitleSummaryResource {
  total: number;
  /** Jabatan yang dipegang minimal satu pegawai */
  used: number;
  unused: number;
  /** Tanpa level, job group, atau job function */
  incomplete: number;
  missing_level: number;
  missing_job_group: number;
  missing_job_function: number;
  by_level: { value: number; label: string; total: number }[];
}
