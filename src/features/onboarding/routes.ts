/**
 * Alamat halaman modul Onboarding. Semua halaman memakai `?batch_id=` supaya
 * batch yang dipilih ikut terbawa saat berpindah halaman.
 */
const BASE = "/dashboard/onboarding";

const withBatch = (path: string, batchId?: number | null) =>
  batchId ? `${path}?batch_id=${batchId}` : path;

export const onboardingRoutes = {
  hub: (batchId?: number | null) => withBatch(BASE, batchId),
  pesertaList: (batchId?: number | null) => withBatch(`${BASE}/peserta`, batchId),
  pesertaCreate: (batchId?: number | null) => withBatch(`${BASE}/peserta/create`, batchId),
  pesertaDetail: (id: number) => `${BASE}/peserta/${id}`,
  pesertaEdit: (id: number) => `${BASE}/peserta/${id}/edit`,
  progress: (batchId?: number | null) => withBatch(`${BASE}/progress`, batchId),
  batchForm: (id: number | "baru") => `${BASE}/batch/${id}`,
  biayaCkl: (batchId?: number | null) => withBatch(`${BASE}/biaya-ckl`, batchId),
  /** Isi lokasi per tahap; `tahap` = ScheduledPhase yang dibuka */
  lokasi: (batchId?: number | null, tahap?: string | null) =>
    `${withBatch(`${BASE}/lokasi`, batchId)}${tahap ? `${batchId ? "&" : "?"}tahap=${tahap}` : ""}`,
};

/** Breadcrumb dasar semua halaman onboarding. */
export const ONBOARDING_CRUMBS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Onboarding", href: BASE },
];

/** Ubah `?batch_id=` (string dari URL) jadi angka; tidak valid -> null. */
export function parseBatchId(raw: string | undefined): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}
