import { apiGet, apiPost } from "@/lib/http-client";
import { formatDateRange } from "@/lib/format";
import { laporanPsdmHref } from "@/features/laporan-psdm/model/section";

/** app/Notifications/ReportAccessGranted.php */
interface ReportAccessData {
  module: "psdm" | "pldp";
  report_id: number;
  rkap_category?: string | null;
  title: string;
  start_date: string | null;
  end_date: string | null;
  owner: string | null;
  can_edit: boolean;
}

interface NotificationResource {
  id: string;
  data: ReportAccessData;
  read_at: string | null;
  created_at: string;
}

export interface Notifikasi {
  id: string;
  /** Kalimat utama, mis. "Head Office memberi akses Lihat & Edit ke laporan PSDM" */
  judul: string;
  /** Nama laporan beserta periodenya */
  laporan: string;
  href: string;
  dibaca: boolean;
  dibuat: string;
}

function toNotifikasi({ id, data, read_at, created_at }: NotificationResource): Notifikasi {
  const jenis = data.module === "psdm" ? "laporan PSDM" : "angkatan PLDP";
  const periode = data.start_date ? formatDateRange(data.start_date, data.end_date) : null;

  return {
    id,
    judul: `${data.owner ?? "Entitas lain"} memberi akses ${data.can_edit ? "Lihat & Edit" : "Lihat"} ke ${jenis}`,
    laporan: periode ? `${data.title} (${periode})` : data.title,
    href: data.module === "psdm" ? laporanPsdmHref(data.report_id, data.rkap_category) : `/dashboard/pldp/${data.report_id}`,
    dibaca: read_at !== null,
    dibuat: created_at,
  };
}

/** GET /api/notifications: 20 terbaru + jumlah yang belum dibaca */
export async function getNotifikasi(signal?: AbortSignal) {
  const { data } = await apiGet<{ unread_count: number; items: NotificationResource[] }>(
    "/api/notifications",
    undefined,
    signal,
  );

  return { belumDibaca: data.unread_count, items: data.items.map(toNotifikasi) };
}

export async function tandaiDibaca(id: string) {
  await apiPost(`/api/notifications/${id}/read`);
}

export async function tandaiSemuaDibaca() {
  await apiPost("/api/notifications/read-all");
}
