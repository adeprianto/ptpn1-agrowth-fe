"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ExternalLink, Eye, Pencil, Plus, Trash2, Users } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  actionsColumn,
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  NUMBER_CELL_CLASS,
  rowNumberColumn,
} from "@/components/shared/data-table";
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  Field,
  StaticValue,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAuth } from "@/hooks/useAuth";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { formatDate, formatNumber, formatRupiah } from "@/lib/format";
import { formatDateLabel } from "@/lib/holiday-dates";
import {
  ENTITY_TIPE_BY_TYPE,
  ENTITY_TIPE_LABEL,
} from "@/features/organisasi/model/entity";
import { KelolaPesertaModal } from "./KelolaPesertaModal";
import { LaporanEntityModal } from "./LaporanEntityModal";
import {
  deleteLaporanEntity,
  getEntityPelapor,
  getKegiatan,
} from "../api/budaya";
import {
  kategoriTone,
  tampilanProgram,
  totalJamLaporan,
  type KegiatanBudayaDetail as KegiatanBudayaDetailData,
  type LaporanEntity,
  breadcrumbProgramBudaya,
  DAFTAR_PROGRAM_PATH,
  PROGRAM_BUDAYA_PATH,
} from "../model/budaya";
import { canManageHeadOffice } from "@/types/auth";

const col = createDataTableColumnHelper<LaporanEntity>();

/** Satu isian hanya-baca: label di atas, nilai di bawah. */
function Info({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Field label={label} className={className}>
      <StaticValue>{children}</StaticValue>
    </Field>
  );
}

/** Dialog yang sedang terbuka di atas halaman detail. */
type Dialog =
  | { jenis: "laporan"; laporan: LaporanEntity | null }
  | { jenis: "peserta"; laporan: LaporanEntity };

/**
 * Detail satu kegiatan budaya: informasi kegiatan, lalu laporan tiap entity
 * (peserta, jam formal learning, biaya) beserta daftar karyawan pesertanya.
 *
 * Laporan hanya bisa diubah oleh akun yang entity pelapornya ada di dalam
 * cakupannya; laporan entity lain tetap terlihat, tetapi hanya-baca.
 */
export function KegiatanBudayaDetail({ kegiatanId }: { kegiatanId: string }) {
  // data kegiatan diubah Head Office; entity lain cukup mengisi laporannya
  const canManageHo = canManageHeadOffice(useAuth().user);
  const {
    data: terbaru,
    error,
    refresh,
  } = useAsyncData((signal) => getKegiatan(kegiatanId, signal), {
    deps: [kegiatanId],
  });
  // Selama diambil ulang (setelah simpan laporan / peserta) data lama tetap
  // ditampilkan, supaya halaman tidak berkedip kembali ke "Memuat...".
  const [tersimpan, setTersimpan] = useState<KegiatanBudayaDetailData | null>(
    null,
  );
  if (terbaru && terbaru !== tersimpan) setTersimpan(terbaru);
  const data = terbaru ?? (tersimpan?.id === kegiatanId ? tersimpan : null);
  const pelapor = useAsyncData(getEntityPelapor);
  const [dialog, setDialog] = useState<Dialog | null>(null);

  const hapus = useDeleteConfirm<LaporanEntity>({
    onDelete: (row) => deleteLaporanEntity(kegiatanId, row.id),
    onSuccess: refresh,
    successMessage: (row) => `Laporan "${row.entityNama}" berhasil dihapus`,
    errorMessage: () => "Laporan gagal dihapus",
  });

  // `ask` beridentitas tetap, jadi aman jadi dependensi konfigurasi tabel
  const tanyaHapus = hapus.ask;
  const laporan = data?.laporan;
  const daftarPelapor = pelapor.data;

  // entity dalam cakupan akun yang belum punya laporan untuk kegiatan ini
  const entityTersedia = useMemo(() => {
    const sudahMelapor = new Set(laporan?.map((item) => item.entityId));
    return (daftarPelapor ?? []).filter(
      (entity) => !sudahMelapor.has(entity.id),
    );
  }, [daftarPelapor, laporan]);

  const config = useMemo(() => {
    const bolehKelola = new Set(daftarPelapor?.map((entity) => entity.id));

    return defineTableConfig<LaporanEntity>({
      getRowId: (row) => row.id,
      tableClassName: "min-w-280",
      emptyMessage: "Belum ada entity yang melaporkan kegiatan ini.",
      columns: col.columns([
        rowNumberColumn<LaporanEntity>(1),
        col.accessor("entityNama", {
          header: "Entity Pelapor",
          meta: { nowrap: true },
          cell: ({ row }) => (
            <>
              <p className="font-medium text-slate-800">
                {row.original.entityNama}
              </p>
              {row.original.entityTipe && (
                <p className="text-xs text-slate-500">
                  {
                    ENTITY_TIPE_LABEL[
                      ENTITY_TIPE_BY_TYPE[row.original.entityTipe]
                    ]
                  }
                </p>
              )}
            </>
          ),
        }),
        col.accessor((row) => row.peserta.length, {
          id: "jumlahPeserta",
          header: "Peserta",
          meta: {
            align: "right",
            nowrap: true,
            cellClassName: NUMBER_CELL_CLASS,
          },
          cell: ({ getValue }) =>
            getValue() === 0 ? "-" : `${formatNumber(getValue())} orang`,
        }),
        col.accessor((row) => row.jamFormal ?? 0, {
          id: "jamFormal",
          header: "Jam Formal Learning",
          meta: {
            align: "right",
            nowrap: true,
            cellClassName: NUMBER_CELL_CLASS,
          },
          cell: ({ row }) => {
            const { jamFormal, jamPerHari } = row.original;
            if (jamFormal === null) return "-";

            return (
              <>
                <p>{formatNumber(jamFormal)} jam / peserta</p>
                <p className="text-xs text-slate-500">
                  {jamPerHari !== null &&
                    `${formatNumber(jamPerHari)} jam/hari · `}
                  total {formatNumber(totalJamLaporan(row.original))} jam
                </p>
              </>
            );
          },
        }),
        col.accessor("totalBiaya", {
          header: "Biaya Kegiatan",
          meta: {
            align: "right",
            nowrap: true,
            cellClassName: "font-medium text-slate-800 tabular-nums",
          },
          cell: ({ getValue }) => formatRupiah(getValue()),
        }),
        col.accessor((row) => row.linkDokumentasi ?? "", {
          id: "linkDokumentasi",
          header: "Dokumentasi",
          enableSorting: false,
          meta: { nowrap: true },
          cell: ({ row }) =>
            row.original.linkDokumentasi ? (
              <a
                href={row.original.linkDokumentasi}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary-700 hover:underline"
              >
                Buka <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : (
              <span className="text-slate-500">-</span>
            ),
        }),
        actionsColumn<LaporanEntity>({
          ariaLabel: (row) => `Aksi untuk laporan ${row.entityNama}`,
          actions: (row) =>
            bolehKelola.has(row.entityId)
              ? [
                  {
                    label: "Kelola Peserta",
                    icon: Users,
                    onClick: () =>
                      setDialog({ jenis: "peserta", laporan: row }),
                  },
                  {
                    label: "Ubah Laporan",
                    icon: Pencil,
                    onClick: () =>
                      setDialog({ jenis: "laporan", laporan: row }),
                  },
                  {
                    label: "Hapus",
                    icon: Trash2,
                    variant: "danger" as const,
                    onClick: () => tanyaHapus(row),
                  },
                ]
              : [
                  {
                    label: "Lihat Peserta",
                    icon: Eye,
                    onClick: () =>
                      setDialog({ jenis: "peserta", laporan: row }),
                  },
                ],
        }),
      ]),
    });
  }, [daftarPelapor, tanyaHapus, setDialog]);

  const totalPeserta =
    laporan?.reduce((jumlah, item) => jumlah + item.peserta.length, 0) ?? 0;
  const totalBiaya =
    laporan?.reduce((jumlah, item) => jumlah + item.totalBiaya, 0) ?? 0;
  const hariKalender =
    data && data.hariEfektif !== null
      ? data.hariEfektif + data.tanggalLibur.length
      : null;
  const bolehKelolaDialog =
    dialog?.jenis === "peserta" &&
    Boolean(
      daftarPelapor?.some((entity) => entity.id === dialog.laporan.entityId),
    );

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          ...breadcrumbProgramBudaya(canManageHo),
          ...(data
            ? [
                {
                  label: data.programNama,
                  href: `${DAFTAR_PROGRAM_PATH}/${data.programId}`,
                },
              ]
            : []),
          { label: data?.nama ?? "Detail Kegiatan" },
        ]}
      />

      <PageHeader
        title={data?.nama ?? "Detail Kegiatan"}
        description={
          data
            ? [data.programNama, data.programTahun, data.kategoriLabel]
                .filter(Boolean)
                .join(" · ")
            : undefined
        }
        action={
          data &&
          canManageHo && (
            <ButtonLink
              href={`${PROGRAM_BUDAYA_PATH}/${kegiatanId}/edit`}
              size="lg"
              icon={Pencil}
            >
              Ubah Kegiatan
            </ButtonLink>
          )
        }
      />

      {error && <Alert tone="error">Gagal memuat kegiatan: {error}</Alert>}

      {!data ? (
        !error && (
          <Card padding="roomy" className="text-center text-sm text-slate-500">
            Memuat data kegiatan...
          </Card>
        )
      ) : (
        <>
          {/* 1. Informasi kegiatan */}
          <Card padding="roomy">
            <CardHeader
              title={
                <span className="flex flex-wrap items-center gap-2">
                  Informasi Kegiatan{" "}
                  <Badge
                    tone={
                      tampilanProgram(data.programNama, data.programKelompok)
                        .tone
                    }
                  >
                    {data.programNama}
                  </Badge>{" "}
                  {data.kategori && (
                    <Badge tone={kategoriTone(data.kategori)} variant="outline">
                      {data.kategoriLabel}
                    </Badge>
                  )}
                </span>
              }
            />
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Info label="Program">{data.programNama}</Info>
              <Info label="Kategori Kegiatan">{data.kategoriLabel}</Info>
              <Info label="Tanggal Kegiatan">
                {data.mulai
                  ? `${formatDate(data.mulai)} – ${formatDate(data.selesai)}`
                  : "-"}
              </Info>
              <Info label="Lama Kegiatan">
                {data.hariEfektif === null
                  ? "-"
                  : data.tanggalLibur.length > 0
                    ? `${formatNumber(data.hariEfektif)} hari efektif dari ${formatNumber(hariKalender)} hari`
                    : `${formatNumber(data.hariEfektif)} hari`}
              </Info>
              <Info label="Tanggal Libur">
                {data.tanggalLibur.length > 0
                  ? data.tanggalLibur.map(formatDateLabel).join(", ")
                  : "-"}
              </Info>
              {data.deskripsi && (
                <Info label="Deskripsi" className="sm:col-span-2 lg:col-span-3">
                  <span className="whitespace-pre-line">{data.deskripsi}</span>
                </Info>
              )}
            </div>
          </Card>

          {/* 2. Laporan per entity */}
          <Card padding="roomy">
            <CardHeader
              title={
                <span className="flex flex-wrap items-center gap-2">
                  Laporan per Entity{" "}
                  <Badge tone="emerald">
                    {formatNumber(data.laporan.length)} Entity
                  </Badge>
                </span>
              }
              description={
                data.laporan.length > 0
                  ? `Total ${formatNumber(totalPeserta)} peserta · ${formatRupiah(totalBiaya)}`
                  : "Satu kegiatan dilaporkan oleh tiap entity (Head Office / Regional) yang mengikutinya"
              }
              action={
                entityTersedia.length > 0 && (
                  <Button
                    icon={Plus}
                    onClick={() =>
                      setDialog({ jenis: "laporan", laporan: null })
                    }
                  >
                    Tambah Laporan
                  </Button>
                )
              }
            />

            {pelapor.error && (
              <Alert tone="error" className="mt-4">
                Gagal memuat entity pelapor: {pelapor.error}
              </Alert>
            )}
            {daftarPelapor?.length === 0 && (
              <Alert tone="info" className="mt-4">
                Laporan Program Budaya diisi di tingkat Head Office atau
                Regional, jadi akun ini hanya bisa melihatnya.
              </Alert>
            )}

            <div className="mt-5">
              <DataTable config={config} data={data.laporan} />
            </div>
          </Card>
        </>
      )}

      {dialog?.jenis === "laporan" && data && (
        <LaporanEntityModal
          kegiatanId={kegiatanId}
          hariEfektif={data.hariEfektif}
          laporan={dialog.laporan}
          entityOptions={entityTersedia}
          onClose={() => setDialog(null)}
          onSaved={refresh}
        />
      )}

      {dialog?.jenis === "peserta" && (
        <KelolaPesertaModal
          kegiatanId={kegiatanId}
          laporan={dialog.laporan}
          readOnly={!bolehKelolaDialog}
          onClose={() => setDialog(null)}
          onSaved={refresh}
        />
      )}

      <ConfirmDialog
        open={hapus.target !== null}
        title={`Hapus laporan ${hapus.target?.entityNama}?`}
        description="Laporan beserta data pesertanya akan dihapus permanen."
        impact={
          hapus.target
            ? [
                {
                  label: "Peserta terdaftar",
                  value: formatNumber(hapus.target.peserta.length),
                },
                {
                  label: "Total biaya",
                  value: formatRupiah(hapus.target.totalBiaya),
                },
              ]
            : undefined
        }
        confirmLabel="Hapus"
        variant="danger"
        loading={hapus.deleting}
        onConfirm={hapus.confirm}
        onCancel={hapus.cancel}
      />
    </div>
  );
}
