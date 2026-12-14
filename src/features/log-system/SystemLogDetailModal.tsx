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
import { formatNumber, orDash } from "@/lib/format";
import {
  CATEGORY_LABEL,
  formatRoute,
  getSystemLog,
  LEVEL_LABEL,
  SOURCE_LABEL,
  type SystemLog,
} from "./api";

const waktu = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "medium",
});

/** Kunci `context` yang ditampilkan dengan label; kunci lain tampil apa adanya. */
const CONTEXT_LABEL: Record<string, string> = {
  digest: "Digest Next.js",
  command: "Command Artisan",
  sql: "SQL (tanpa nilai)",
  error_info: "Kode error database",
  note: "Catatan",
};

function formatContextValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "-";
  if (Array.isArray(value)) return value.map(String).join(" · ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

interface SystemLogDetailModalProps {
  /** Baris dari tabel; ringkasannya langsung tampil sambil detail dimuat */
  log: SystemLog;
  onClose: () => void;
}

/**
 * Detail satu grup error: pesan lengkap, lokasi, request, trace, dan context.
 * Dirender hanya saat ada baris terpilih, jadi fetch selalu segar.
 */
export function SystemLogDetailModal({
  log,
  onClose,
}: SystemLogDetailModalProps) {
  const {
    data: detail,
    loading,
    error,
    refresh,
  } = useAsyncData((signal) => getSystemLog(log.id, signal), {
    deps: [log.id],
  });

  const category = CATEGORY_LABEL[log.category];
  const level = LEVEL_LABEL[log.level];
  const context = Object.entries(detail?.context ?? {});

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Detail System Log"
      description={`Terakhir terlihat ${waktu.format(new Date(log.last_seen_at))}`}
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
            <Badge tone={category?.tone ?? "slate"}>
              {category?.label ?? log.category}
            </Badge>
            <Badge tone={level?.tone ?? "slate"} variant="outline">
              {level?.label ?? log.level}
            </Badge>
            <Badge variant="outline">
              {SOURCE_LABEL[log.source] ?? log.source}
            </Badge>
          </div>
          <p className="text-sm font-medium wrap-break-word text-slate-900">
            {log.message}
          </p>
          {log.exception_class && (
            <p className="font-mono text-xs break-all text-slate-500">
              {log.exception_class}
            </p>
          )}
        </div>

        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <Item label="Lokasi" wide>
            <span className="font-mono text-xs break-all">
              {log.file
                ? `${log.file}${log.line !== null ? `:${log.line}` : ""}`
                : "-"}
            </span>
          </Item>
          <Item label="Pertama terlihat">
            {waktu.format(new Date(log.created_at))}
          </Item>
          <Item label="Jumlah kejadian">{formatNumber(log.occurrences)}×</Item>
          <Item label="Route">
            <span className="font-mono text-xs break-all">
              {formatRoute(log)}
            </span>
          </Item>
          <Item label="Status">{orDash(log.status_code)}</Item>
          <Item label="Akun">{orDash(log.email)}</Item>
          <Item label="Entity akun">{orDash(log.entity?.name)}</Item>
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
          <Item label="Fingerprint" wide>
            <span className="font-mono text-xs break-all text-slate-600">
              {log.fingerprint}
            </span>
          </Item>
        </dl>

        {loading && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Spinner size="sm" /> Memuat trace...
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
              <h3 className="text-sm font-semibold text-slate-900">Trace</h3>
              {detail.trace.length > 0 ? (
                <ol className="max-h-64 space-y-1 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-700">
                  {detail.trace.map((frame, index) => (
                    <li key={`${index}-${frame}`} className="break-all">
                      <span className="mr-2 text-slate-400 select-none">
                        #{index}
                      </span>
                      {frame}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-slate-500">
                  Trace tidak tersedia untuk kejadian ini.
                </p>
              )}
            </section>

            {context.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Context
                </h3>
                <dl className="grid gap-x-6 gap-y-2 text-sm">
                  {context.map(([key, value]) => (
                    <Item key={key} label={CONTEXT_LABEL[key] ?? key}>
                      <span className="font-mono text-xs break-all">
                        {formatContextValue(value)}
                      </span>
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
