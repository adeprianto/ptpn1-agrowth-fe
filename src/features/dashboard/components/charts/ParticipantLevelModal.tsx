"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { cn } from "cn";
import { DataTablePagination } from "@/components/shared/data-table/DataTablePagination";
import {
  Alert,
  Badge,
  DownloadButton,
  Modal,
  SearchInput,
  Skeleton,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatDate, formatNumber } from "@/lib/format";
import {
  downloadDashboardParticipants,
  getDashboardParticipants,
} from "../../api/dashboard";
import { SerapanBadge } from "./overTarget";
import { percentOf } from "./format";

const SEARCH_DEBOUNCE_MS = 300;

interface ParticipantLevelModalProps {
  open: boolean;
  onClose: () => void;
  tahun: number;
  level: number;
  /** Kosong = seluruh entity yang boleh dilihat akun ini */
  entityId?: number;
  /** Mis. "Regional 2" atau "Seluruh PTPN" */
  cakupan: string;
  terlatih: number;
  target: number;
}

/**
 * Daftar orang di balik kartu peserta BOD-n: satu baris per orang, dihitung
 * dengan aturan yang sama dengan kartunya. Baris bisa dibuka untuk melihat
 * kegiatan yang diikuti tahun itu.
 */
export function ParticipantLevelModal({
  open,
  onClose,
  tahun,
  level,
  entityId,
  cakupan,
  terlatih,
  target,
}: ParticipantLevelModalProps) {
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(draft.trim());
      setPageIndex(0);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draft]);

  const query = { tahun, level, entityId, search };
  const { data, loading, error } = useAsyncData(
    (signal) =>
      getDashboardParticipants(
        { ...query, page: pageIndex + 1, perPage: pageSize },
        signal,
      ),
    {
      deps: [tahun, level, entityId, search, pageIndex, pageSize],
      enabled: open,
    },
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={`Peserta BOD-${level} · ${cakupan} · ${tahun}`}
      description={
        <span className="flex flex-wrap items-center gap-2">
          {formatNumber(terlatih)} orang terlatih dari RKAP{" "}
          {formatNumber(target)} orang
          <SerapanBadge
            percent={percentOf(terlatih, target)}
            overTitle="Melebihi RKAP peserta"
          />
        </span>
      }
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="sm:w-72">
          <SearchInput
            value={draft}
            onValueChange={setDraft}
            placeholder="Cari nama atau NIK..."
            aria-label="Cari peserta"
          />
        </div>
        <DownloadButton
          size="sm"
          align="end"
          onDownload={() => downloadDashboardParticipants(query)}
          disabled={!data || data.total === 0}
          hint={search ? "Sesuai pencarian" : "Seluruh peserta di daftar ini"}
        >
          Unduh Excel (.xlsx)
        </DownloadButton>
      </div>

      {error && (
        <div className="mt-3">
          <Alert tone="error">Gagal memuat peserta: {error}</Alert>
        </div>
      )}

      <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th className="w-8 px-3 py-2" />
              <th className="px-3 py-2 font-medium">Nama</th>
              <th className="px-3 py-2 font-medium">NIK / SAP</th>
              <th className="px-3 py-2 font-medium">Jabatan & Unit</th>
              {entityId === undefined && (
                <th className="px-3 py-2 font-medium">Regional</th>
              )}
              <th className="px-3 py-2 text-right font-medium">Pelatihan</th>
              <th className="px-3 py-2 text-right font-medium">Total Jam</th>
            </tr>
          </thead>
          <tbody>
            {!data && loading && (
              <tr>
                <td colSpan={7} className="p-3">
                  <Skeleton className="h-40 rounded-lg" />
                </td>
              </tr>
            )}
            {data?.rows.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-3 py-8 text-center text-slate-500"
                >
                  {search
                    ? `Tidak ada peserta yang cocok dengan "${search}".`
                    : "Belum ada peserta di level ini."}
                </td>
              </tr>
            )}
            {data?.rows.map((row) => {
              const open = expanded === row.key;
              return (
                <Fragment key={row.key}>
                  <tr className="border-t border-slate-100 align-top">
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => setExpanded(open ? null : row.key)}
                        aria-expanded={open}
                        aria-label={`${open ? "Tutup" : "Lihat"} pelatihan ${row.name}`}
                        className="rounded p-0.5 text-slate-500 hover:bg-slate-100"
                      >
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 transition-transform",
                            open && "rotate-180",
                          )}
                        />
                      </button>
                    </td>
                    <td className="px-3 py-2">
                      {row.employee_id !== null ? (
                        <Link
                          href={`/dashboard/pegawai/${row.employee_id}`}
                          className="font-medium text-primary-700 hover:underline"
                        >
                          {row.name}
                        </Link>
                      ) : (
                        <span className="flex flex-wrap items-center gap-2 font-medium text-slate-800">
                          {row.name}
                          <Badge tone="amber">Belum terdaftar</Badge>
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 tabular-nums text-slate-600">
                      {row.nik ?? "-"}
                    </td>
                    <td className="px-3 py-2 text-slate-600">
                      <p>{row.position ?? "-"}</p>
                      <p className="text-xs text-slate-500">
                        {row.unit ?? "-"}
                      </p>
                    </td>
                    {entityId === undefined && (
                      <td className="px-3 py-2 text-slate-600">
                        {row.regional ?? "-"}
                      </td>
                    )}
                    <td className="px-3 py-2 text-right tabular-nums">
                      {formatNumber(row.trainings)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {formatNumber(row.hours)}
                    </td>
                  </tr>
                  {open && (
                    <tr className="bg-slate-50">
                      <td />
                      <td colSpan={6} className="px-3 py-2">
                        <ul className="space-y-1 text-xs text-slate-600">
                          {row.activities.map((activity, index) => (
                            <li
                              key={`${activity.date}-${index}`}
                              className="flex flex-wrap justify-between gap-x-4"
                            >
                              <span>
                                <span className="font-medium text-slate-800">
                                  {activity.name}
                                </span>{" "}
                                · {activity.category}
                              </span>
                              <span className="tabular-nums">
                                {formatDate(activity.date)} ·{" "}
                                {formatNumber(activity.hours)} jam
                              </span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <DataTablePagination
        className="mt-3"
        pageIndex={pageIndex}
        pageSize={pageSize}
        totalRows={data?.total ?? 0}
        loading={loading}
        onPageIndexChange={setPageIndex}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPageIndex(0);
        }}
      />
    </Modal>
  );
}
