"use client";

import type { ReactNode } from "react";
import {
  Alert,
  Badge,
  Button,
  Modal,
  ModalActions,
  Spinner,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatDate, formatNumber, formatRupiah, orDash } from "@/lib/format";
import {
  ACTION_LABEL,
  getActivityLog,
  isFailed,
  moduleLabel,
  type ActivityChange,
  type ActivityLog,
} from "./api";

const waktu = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "medium",
});

/** Nama field yang sering muncul di `changes`; selain ini memakai nama field yang dirapikan. */
const FIELD_LABEL: Record<string, string> = {
  name: "Nama",
  status: "Status",
  cost: "Biaya",
  total_cost: "Total biaya",
  ckl_cost: "Biaya Onboarding",
  date: "Tanggal",
  start_date: "Tanggal mulai",
  end_date: "Tanggal selesai",
  vendor_id: "Penyelenggara",
  participants_count: "Jumlah peserta",
  financing_category: "Kategori pembiayaan",
  rkap_realization: "Realisasi RKAP",
};

/** Kunci `meta` yang ditampilkan dengan label; kunci lain tampil apa adanya. */
const META_LABEL: Record<string, string> = {
  rows: "Jumlah baris",
  created: "Baris dibuat",
  replaced: "Menggantikan data lama",
  skipped: "Dilewati",
  added: "Ditambah",
  removed: "Dihapus",
  errors: "Gagal",
  via: "Lewat",
  command: "Command",
  account: "Akun saat kejadian",
  ids: "Id yang berubah",
  fields: "Field yang gagal validasi",
  remember: "Ingat saya",
  entity: "Entity akun",
  from: "Dari",
  to: "Menjadi",
};

const MAX_LIST_ITEMS = 20;

function humanize(key: string): string {
  const text = key.replace(/_id$/, "").replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function guessType(field: string, value: unknown): ActivityChange["type"] {
  if (/(cost|biaya|amount|budget|price|anggaran|realization)/i.test(field))
    return "money";
  if (
    /(date|tanggal)$/i.test(field) ||
    (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value))
  ) {
    return "date";
  }
  if (typeof value === "number") return "number";
  return "text";
}

function formatList(values: unknown[]): string {
  const shown = values.slice(0, MAX_LIST_ITEMS).map(String).join(", ");
  const rest = values.length - MAX_LIST_ITEMS;
  return rest > 0 ? `${shown}, dan ${rest} lainnya` : shown;
}

function formatValue(value: unknown, type: ActivityChange["type"]): string {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "boolean") return value ? "Ya" : "Tidak";
  if (Array.isArray(value)) return value.length ? formatList(value) : "-";
  if (typeof value === "object") return JSON.stringify(value);

  const numeric = typeof value === "number" ? value : Number(value);

  if (type === "money" && Number.isFinite(numeric))
    return formatRupiah(numeric);
  if (type === "number" && Number.isFinite(numeric))
    return formatNumber(numeric);
  if (type === "date" && typeof value === "string") {
    // nilai datetime (ada jam) ditampilkan lengkap, tanggal saja memakai format panjang
    return value.includes("T") || value.includes(" ")
      ? waktu.format(new Date(value))
      : formatDate(value.slice(0, 10));
  }
  return String(value);
}

function formatMetaValue(key: string, value: unknown): string {
  if (key === "via" && value === "artisan") return "Artisan";
  if (typeof value === "number") return formatNumber(value);
  return formatValue(value, "text");
}

interface LogAktivitasDetailModalProps {
  /** Baris dari tabel; ringkasannya langsung tampil sambil detail dimuat */
  log: ActivityLog;
  onClose: () => void;
}

/**
 * Detail satu log aktivitas: ringkasan kejadian, perubahan field
 * (Sebelum / Sesudah), dan ringkasan aksi massal dari `meta`.
 * Dirender hanya saat ada baris terpilih, jadi fetch selalu segar.
 */
export function LogAktivitasDetailModal({
  log,
  onClose,
}: LogAktivitasDetailModalProps) {
  const {
    data: detail,
    loading,
    error,
    refresh,
  } = useAsyncData((signal) => getActivityLog(log.id, signal), {
    deps: [log.id],
  });

  const action = ACTION_LABEL[log.action];
  const changes = Object.entries(detail?.changes ?? {});
  const meta = Object.entries(detail?.meta ?? {});

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Detail Log Aktivitas"
      description={waktu.format(new Date(log.created_at))}
      footer={
        <ModalActions>
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
        </ModalActions>
      }
    >
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={action?.tone ?? "slate"}>
              {action?.label ?? log.action}
            </Badge>
            <Badge variant="outline">{moduleLabel(log.module)}</Badge>
          </div>
          <p className="text-sm font-medium text-slate-900">
            {log.description}
          </p>
        </div>

        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <Item label="Data">
            {orDash(log.subject_label)}
            {log.subject_type && (
              <span className="block text-xs text-slate-500">
                {log.subject_type}
                {log.subject_id !== null && ` #${log.subject_id}`}
              </span>
            )}
          </Item>
          <Item label="Data milik">{orDash(log.target_entity?.name)}</Item>
          <Item label="Akun">
            {log.via === "artisan" && !log.email
              ? "Admin server (Artisan)"
              : orDash(log.email)}
            {log.email && log.user_id === null && (
              <span className="block text-xs text-slate-500">
                akun sudah dihapus
              </span>
            )}
          </Item>
          <Item label="Entity akun">{orDash(log.entity?.name)}</Item>
          <Item label="Rute">
            <span className="font-mono text-xs">
              {log.http_method || log.route
                ? `${log.http_method ?? ""} ${log.route ?? ""}`.trim()
                : "-"}
            </span>
          </Item>
          <Item label="Status">
            {log.status_code === null
              ? "-"
              : `${isFailed(log) ? "Gagal" : "Berhasil"} (${log.status_code})`}
          </Item>
          <Item label="Alamat IP">
            <span className="font-mono text-xs">{orDash(log.ip_address)}</span>
          </Item>
          <Item label="Request ID">
            <span className="font-mono text-xs break-all">
              {orDash(log.request_id)}
            </span>
          </Item>
          <Item label="Perangkat" wide>
            <span className="text-xs text-slate-600">
              {orDash(log.user_agent)}
            </span>
          </Item>
        </dl>

        {loading && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Spinner size="sm" /> Memuat rincian...
          </div>
        )}

        {error && (
          <Alert tone="error">
            Gagal memuat rincian log: {error}{" "}
            <button
              type="button"
              className="font-medium underline"
              onClick={refresh}
            >
              Coba lagi
            </button>
          </Alert>
        )}

        {detail && (
          <>
            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Perubahan
              </h3>
              {changes.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="px-4 py-2.5">Field</th>
                        <th className="px-4 py-2.5">Sebelum</th>
                        <th className="px-4 py-2.5">Sesudah</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {changes.map(([field, change]) => {
                        const type =
                          change.type ??
                          guessType(field, change.to ?? change.from);
                        return (
                          <tr key={field}>
                            <td className="px-4 py-2.5 text-slate-700">
                              {change.label ??
                                FIELD_LABEL[field] ??
                                humanize(field)}
                            </td>
                            <td className="px-4 py-2.5 text-slate-500 tabular-nums">
                              {formatValue(change.from, type)}
                            </td>
                            <td className="px-4 py-2.5 font-medium text-slate-900 tabular-nums">
                              {formatValue(change.to, type)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  Tidak ada rincian perubahan field untuk aksi ini.
                </p>
              )}
            </section>

            {meta.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Ringkasan
                </h3>
                <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                  {meta.map(([key, value]) => (
                    <Item key={key} label={META_LABEL[key] ?? humanize(key)}>
                      {formatMetaValue(key, value)}
                    </Item>
                  ))}
                </dl>
              </section>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

function Item({
  label,
  wide,
  children,
}: {
  label: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-slate-800">{children}</dd>
    </div>
  );
}
