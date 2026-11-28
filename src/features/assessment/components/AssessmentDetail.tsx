"use client";

import { useMemo, type ReactNode } from "react";
import { Pencil, Users } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { DetailPageState } from "@/components/shared/DetailPageState";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  rowNumberColumn,
} from "@/components/shared/data-table";
import { Badge, ButtonLink, Card, CardHeader, Field, StaticValue } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatDate, formatNumber, formatRupiah, orDash } from "@/lib/format";
import { levelBodLabel } from "@/features/pegawai/model/pegawai";
import { KhususHeadOffice } from "./KhususHeadOffice";
import { BelumTerdaftarBadge } from "./PesertaBadge";
import { getKegiatan } from "../api/assessment";
import { ASSESSMENT_PATH, type PesertaAssessment } from "../model/assessment";

const col = createDataTableColumnHelper<PesertaAssessment>();

function Info({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <Field label={label} className={className}>
      <StaticValue>{children}</StaticValue>
    </Field>
  );
}

/** Ringkasan biaya satu kegiatan: total biaya assessment dan rata-rata per peserta. */
function RincianBiaya({ totalBiaya, jumlahPeserta }: { totalBiaya: number; jumlahPeserta: number }) {
  return (
    <dl className="divide-y divide-slate-100 text-sm">
      <div className="pb-3">
        <dt className="font-medium text-slate-700">Total Biaya Assessment</dt>
        <dd className="mt-1 text-xl font-semibold tabular-nums text-slate-900">{formatRupiah(totalBiaya)}</dd>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2">
        <dt className="text-slate-600">Peserta</dt>
        <dd className="tabular-nums text-slate-800">{formatNumber(jumlahPeserta)} orang</dd>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 pt-2">
        <dt className="text-slate-600">Rata-rata / peserta</dt>
        <dd className="tabular-nums text-slate-800">
          {jumlahPeserta > 0 ? formatRupiah(totalBiaya / jumlahPeserta) : "-"}
        </dd>
      </div>
    </dl>
  );
}

/**
 * Detail satu kegiatan assessment: informasi kegiatan, rincian biaya, dan
 * daftar peserta beserta biaya per orang (hanya-baca). Peserta dan biaya
 * diubah di halaman Kelola Peserta.
 */
export function AssessmentDetail({ kegiatanId }: { kegiatanId: string }) {
  return (
    <KhususHeadOffice>
      <AssessmentDetailContent kegiatanId={kegiatanId} />
    </KhususHeadOffice>
  );
}

function AssessmentDetailContent({ kegiatanId }: { kegiatanId: string }) {
  const query = useAsyncData((signal) => getKegiatan(kegiatanId, signal), { deps: [kegiatanId] });
  const data = query.data;

  const config = useMemo(
    () =>
      defineTableConfig<PesertaAssessment>({
        getRowId: (row) => row.id,
        tableClassName: "min-w-220",
        density: "compact",
        emptyMessage: "Belum ada peserta. Buka Kelola Peserta & Biaya untuk menambahkan.",
        columns: col.columns([
          rowNumberColumn<PesertaAssessment>(1),
          col.accessor((row) => row.nama, {
            id: "nama",
            header: "Peserta",
            meta: { search: { placeholder: "Cari nama..." }, width: "min-w-60" },
            cell: ({ row }) => (
              <>
                <p className="font-medium text-slate-800">{row.original.nama}</p>
                <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                  <span className="font-mono">{row.original.nik ?? "Tanpa NIK SAP"}</span>
                  {!row.original.pegawaiId && <BelumTerdaftarBadge />}
                </p>
              </>
            ),
          }),
          col.accessor((row) => row.jabatan ?? "", {
            id: "jabatan",
            header: "Jabatan",
            meta: { width: "min-w-56", cellClassName: "text-slate-700" },
            cell: ({ row }) => (
              <>
                <p>{orDash(row.original.jabatan)}</p>
                {row.original.levelBod !== null && (
                  <p className="text-xs text-slate-500">{levelBodLabel(row.original.levelBod)}</p>
                )}
              </>
            ),
          }),
          col.accessor((row) => row.entityNama ?? "", {
            id: "entity",
            header: "Entity",
            meta: { width: "min-w-44", cellClassName: "text-slate-700" },
            cell: ({ row }) => (
              <>
                <p>{orDash(row.original.entityNama)}</p>
                {row.original.regional && row.original.regional !== row.original.entityNama && (
                  <p className="text-xs text-slate-500">{row.original.regional}</p>
                )}
              </>
            ),
          }),
          col.accessor((row) => row.biaya, {
            id: "assessment",
            header: "Biaya Assessment",
            meta: { align: "right", nowrap: true, cellClassName: "font-medium text-slate-800 tabular-nums" },
            cell: ({ getValue }) => formatRupiah(getValue()),
          }),
        ]),
      }),
    [],
  );

  if (!data) {
    return (
      <DetailPageState
        query={query}
        resource="kegiatan assessment"
        backHref={ASSESSMENT_PATH}
        backLabel="Kembali ke daftar Assessment"
      />
    );
  }

  const belumTerdaftar = data.peserta.filter((peserta) => !peserta.pegawaiId).length;

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Assessment", href: ASSESSMENT_PATH },
          { label: data.nama },
        ]}
      />

      <PageHeader
        title={data.nama}
        description={[data.vendor, `${formatDate(data.mulai)} – ${formatDate(data.selesai)}`]
          .filter(Boolean)
          .join(" · ")}
        action={
          <ButtonLink href={`${ASSESSMENT_PATH}/${kegiatanId}/edit`} size="lg" variant="secondary" icon={Pencil}>
            Ubah Kegiatan
          </ButtonLink>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card padding="roomy" className="lg:col-span-2">
          <CardHeader title="Informasi Kegiatan" />
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Info label="Vendor">{data.vendor ?? "-"}</Info>
            <Info label="Pembebanan Biaya">{data.bebanEntity ?? "Head Office"}</Info>
            <Info label="Tanggal Mulai">{formatDate(data.mulai)}</Info>
            <Info label="Tanggal Selesai">{formatDate(data.selesai)}</Info>
            {data.deskripsi && (
              <Info label="Deskripsi" className="sm:col-span-2">
                <span className="whitespace-pre-line">{data.deskripsi}</span>
              </Info>
            )}
          </div>
        </Card>

        <Card padding="roomy">
          <CardHeader title="Biaya" />
          <div className="mt-3">
            <RincianBiaya totalBiaya={data.totalBiaya} jumlahPeserta={data.jumlahPeserta} />
          </div>
        </Card>
      </div>

      <Card padding="roomy">
        <CardHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              Peserta
              <Badge tone="emerald">{formatNumber(data.peserta.length)} Orang</Badge>
              {belumTerdaftar > 0 && (
                <Badge tone="amber" variant="outline">
                  {formatNumber(belumTerdaftar)} belum terdaftar
                </Badge>
              )}
            </span>
          }
          description="Biaya assessment per orang."
          action={
            <ButtonLink href={`${ASSESSMENT_PATH}/${kegiatanId}/peserta`} icon={Users}>
              Kelola Peserta & Biaya
            </ButtonLink>
          }
        />
        <div className="mt-5">
          <DataTable config={config} data={data.peserta} />
        </div>
      </Card>
    </div>
  );
}
