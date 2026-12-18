"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Eye, MessageSquarePlus, Pencil, Trash2, Users } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DetailPageState } from "@/components/shared/DetailPageState";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  rowNumberColumn,
} from "@/components/shared/data-table";
import { Badge, Button, ButtonLink, Card, CardHeader, Field, StaticValue } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { formatDate, formatNumber, formatRupiah, orDash } from "@/lib/format";
import { levelBodLabel } from "@/features/pegawai/model/pegawai";
import { FeedbackDetailModal } from "./FeedbackDetailModal";
import { FeedbackFormModal } from "./FeedbackFormModal";
import { KhususHeadOffice } from "./KhususHeadOffice";
import { BelumTerdaftarBadge } from "./PesertaBadge";
import { deleteFeedback, getKegiatan } from "../api/assessment";
import {
  ASSESSMENT_PATH,
  type FeedbackAssessment,
  type KegiatanAssessment,
  type PesertaAssessment,
} from "../model/assessment";

const col = createDataTableColumnHelper<PesertaAssessment>();
const feedbackCol = createDataTableColumnHelper<FeedbackAssessment>();

function Info({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <Field label={label} className={className}>
      <StaticValue>{children}</StaticValue>
    </Field>
  );
}

function BarisBiaya({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2">
      <dt className="text-slate-600">{label}</dt>
      <dd className="tabular-nums text-slate-800">{children}</dd>
    </div>
  );
}

/** Ringkasan biaya satu kegiatan: total (assessment + feedback) beserta rinciannya. */
function RincianBiaya({ data }: { data: KegiatanAssessment }) {
  return (
    <dl className="divide-y divide-slate-100 text-sm">
      <div className="pb-3">
        <dt className="font-medium text-slate-700">Total Biaya</dt>
        <dd className="mt-1 text-xl font-semibold tabular-nums text-slate-900">{formatRupiah(data.totalBiaya)}</dd>
      </div>
      <BarisBiaya label="Biaya Assessment">{formatRupiah(data.biayaAssessment)}</BarisBiaya>
      <BarisBiaya label="Biaya Feedback">{formatRupiah(data.biayaFeedback)}</BarisBiaya>
      <BarisBiaya label="Peserta">{formatNumber(data.jumlahPeserta)} orang</BarisBiaya>
    </dl>
  );
}

/**
 * Detail satu kegiatan assessment: informasi kegiatan, rincian biaya, daftar
 * peserta (hanya-baca; diubah di halaman Kelola Peserta), dan feedback hasil
 * assessment yang bisa ditambah bertahap dari halaman ini.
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
  const { data, refresh } = query;
  /** undefined = modal tertutup, null = tambah feedback baru */
  const [feedbackForm, setFeedbackForm] = useState<FeedbackAssessment | null | undefined>(undefined);
  const [feedbackDetail, setFeedbackDetail] = useState<FeedbackAssessment | null>(null);

  const hapusFeedback = useDeleteConfirm<FeedbackAssessment>({
    onDelete: async (row) => {
      await deleteFeedback(kegiatanId, row.id);
    },
    onSuccess: refresh,
    successMessage: (row) => `Feedback ${formatDate(row.tanggal)} berhasil dihapus`,
    errorMessage: () => "Feedback gagal dihapus",
  });
  const askHapusFeedback = hapusFeedback.ask;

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
          col.accessor((row) => row.feedback?.tanggal ?? "", {
            id: "feedback",
            header: "Feedback",
            meta: { nowrap: true, cellClassName: "text-slate-700" },
            cell: ({ row }) =>
              row.original.feedback ? (
                <>
                  <p>{formatDate(row.original.feedback.tanggal)}</p>
                  <p className="text-xs tabular-nums text-slate-500">{formatRupiah(row.original.feedback.biaya)}</p>
                </>
              ) : (
                <Badge tone="slate" variant="outline">
                  Belum
                </Badge>
              ),
          }),
        ]),
      }),
    [],
  );

  const feedbackConfig = useMemo(
    () =>
      defineTableConfig<FeedbackAssessment>({
        getRowId: (row) => row.id,
        density: "compact",
        emptyMessage: "Belum ada feedback.",
        columns: feedbackCol.columns([
          rowNumberColumn<FeedbackAssessment>(1),
          feedbackCol.accessor((row) => row.tanggal, {
            id: "tanggal",
            header: "Tanggal Feedback",
            meta: { nowrap: true },
            cell: ({ row }) => (
              <button
                type="button"
                className="cursor-pointer font-medium text-slate-800 hover:text-primary-700 hover:underline"
                onClick={() => setFeedbackDetail(row.original)}
              >
                {formatDate(row.original.tanggal)}
              </button>
            ),
          }),
          feedbackCol.accessor((row) => row.catatan ?? "", {
            id: "catatan",
            header: "Catatan",
            meta: { width: "min-w-56", cellClassName: "whitespace-pre-line text-slate-700" },
            cell: ({ row }) => orDash(row.original.catatan),
          }),
          feedbackCol.accessor((row) => row.jumlahPeserta, {
            id: "peserta",
            header: "Peserta",
            meta: { align: "right", nowrap: true, cellClassName: "tabular-nums text-slate-700" },
            cell: ({ getValue }) => `${formatNumber(getValue())} orang`,
          }),
          feedbackCol.accessor((row) => row.totalBiaya, {
            id: "biaya",
            header: "Biaya Feedback",
            meta: { align: "right", nowrap: true, cellClassName: "font-medium text-slate-800 tabular-nums" },
            cell: ({ getValue }) => formatRupiah(getValue()),
          }),
          actionsColumn<FeedbackAssessment>({
            ariaLabel: (row) => `Aksi untuk feedback ${formatDate(row.tanggal)}`,
            actions: (row) => [
              { label: "Lihat Detail", icon: Eye, onClick: () => setFeedbackDetail(row) },
              { label: "Ubah Feedback", icon: Pencil, onClick: () => setFeedbackForm(row) },
              { label: "Hapus", icon: Trash2, variant: "danger" as const, onClick: () => askHapusFeedback(row) },
            ],
          }),
        ]),
      }),
    [askHapusFeedback],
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
  const belumFeedback = data.peserta.filter((peserta) => !peserta.feedback).length;
  // peserta 0 juga membuat belumFeedback 0, jadi dibedakan dulu
  const alasanTanpaFeedback =
    data.peserta.length === 0
      ? "Tambahkan peserta dulu sebelum memberi feedback."
      : belumFeedback === 0
        ? "Semua peserta sudah mendapat feedback."
        : null;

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
            <RincianBiaya data={data} />
          </div>
        </Card>
      </div>

      <Card padding="roomy">
        <CardHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              {/* spasi: tanpa ini nama heading menempel jadi "Peserta2 Orang" */}
              Peserta{" "}
              <Badge tone="emerald">{formatNumber(data.peserta.length)} Orang</Badge>{" "}
              {belumTerdaftar > 0 && (
                <Badge tone="amber" variant="outline">
                  {formatNumber(belumTerdaftar)} belum terdaftar
                </Badge>
              )}
            </span>
          }
          description="Biaya assessment dan feedback per orang."
          action={
            <ButtonLink href={`${ASSESSMENT_PATH}/${kegiatanId}/peserta`} icon={Users}>
              Kelola Peserta & Biaya
            </ButtonLink>
          }
        />
        {data.peserta.length === 0 ? (
          <p className="mt-5 text-sm text-slate-500">Belum ada peserta. Buka Kelola Peserta & Biaya untuk menambahkan.</p>
        ) : (
          <div className="mt-5">
            <DataTable config={config} data={data.peserta} />
          </div>
        )}
      </Card>

      <Card padding="roomy">
        <CardHeader
          title={
            <span className="flex flex-wrap items-center gap-2">
              Feedback{" "}
              <Badge tone="emerald">{formatNumber(data.feedbacks.length)} Kali</Badge>{" "}
              {data.peserta.length > 0 && belumFeedback > 0 && (
                <Badge tone="amber" variant="outline">
                  {formatNumber(belumFeedback)} peserta belum
                </Badge>
              )}
            </span>
          }
          description="Feedback hasil assessment bisa diberikan bertahap. Tiap peserta hanya mendapat satu feedback."
          action={
            // alasan ditulis sebagai teks, bukan tooltip, supaya terbaca di layar sentuh dan keyboard
            <div className="flex flex-col items-end gap-1">
              <Button
                icon={MessageSquarePlus}
                disabled={alasanTanpaFeedback !== null}
                onClick={() => setFeedbackForm(null)}
              >
                Tambah Feedback
              </Button>
              {alasanTanpaFeedback && <p className="text-xs text-slate-500">{alasanTanpaFeedback}</p>}
            </div>
          }
        />
        {data.feedbacks.length === 0 ? (
          <p className="mt-5 text-sm text-slate-500">Belum ada feedback.</p>
        ) : (
          <div className="mt-5">
            <DataTable config={feedbackConfig} data={data.feedbacks} />
          </div>
        )}
      </Card>

      {feedbackDetail && (
        <FeedbackDetailModal
          kegiatan={data}
          feedback={feedbackDetail}
          onClose={() => setFeedbackDetail(null)}
          onEdit={() => {
            setFeedbackForm(feedbackDetail);
            setFeedbackDetail(null);
          }}
        />
      )}

      {feedbackForm !== undefined && (
        <FeedbackFormModal
          kegiatan={data}
          feedback={feedbackForm}
          onClose={() => setFeedbackForm(undefined)}
          onSaved={() => {
            setFeedbackForm(undefined);
            refresh();
          }}
        />
      )}

      <ConfirmDialog
        open={hapusFeedback.target !== null}
        title={`Hapus feedback ${hapusFeedback.target ? formatDate(hapusFeedback.target.tanggal) : ""}?`}
        description="Biaya feedback ini dikeluarkan dari total kegiatan dan pesertanya kembali bisa dipilih di feedback lain."
        confirmLabel="Hapus"
        variant="danger"
        loading={hapusFeedback.deleting}
        onConfirm={hapusFeedback.confirm}
        onCancel={hapusFeedback.cancel}
      />
    </div>
  );
}
