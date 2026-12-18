"use client";

import { useCallback, useState, type ReactNode } from "react";
import {
  ListOrdered,
  Pencil,
  Plus,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DetailPageState } from "@/components/shared/DetailPageState";
import { KhususHeadOffice } from "@/components/shared/KhususHeadOffice";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import {
  Alert,
  Button,
  Card,
  CardHeader,
  EmptyState,
  StaticValue,
  useToast,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { formatNumber, formatRupiah } from "@/lib/format";
import { FunnelPesertaChart } from "./FunnelPesertaChart";
import { ProgramFormModal } from "./ProgramFormModal";
import { TahapanFormModal } from "./TahapanFormModal";
import { TahapanTable } from "./TahapanTable";
import {
  deleteTahapan,
  getProgram,
  reorderTahapan,
  type HasilTahapan,
} from "../api/rekrutmen";
import {
  formatPersen,
  REKRUTMEN_PATH,
  type ProgramRekrutmenDetail,
  type TahapanRekrutmen,
} from "../model/rekrutmen";

/**
 * Detail satu program rekrutmen: ringkasan, grafik penyusutan peserta, dan
 * tabel tahapan seleksi. Tahapan ditambah, diubah, dihapus, dan diurutkan
 * di halaman ini.
 */
/** Satu nilai hanya-baca di dalam `<dl>`: tampilannya sama dengan label isian form. */
function Info({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="mb-1.5 text-sm font-medium text-slate-700">{label}</dt>
      <dd>
        <StaticValue>{children}</StaticValue>
      </dd>
    </div>
  );
}

export function RekrutmenDetail({ programId }: { programId: string }) {
  return (
    <KhususHeadOffice modul="Rekrutmen">
      <RekrutmenDetailContent programId={programId} />
    </KhususHeadOffice>
  );
}

function RekrutmenDetailContent({ programId }: { programId: string }) {
  const toast = useToast();
  const query = useAsyncData((signal) => getProgram(programId, signal), {
    deps: [programId],
  });

  // Setiap perubahan tahapan mengembalikan program terbaru. Hasilnya disimpan
  // di sini supaya halaman tidak dimuat ulang (dan berkedip) setelah simpan.
  const [terbaru, setTerbaru] = useState<ProgramRekrutmenDetail | null>(null);
  const data = terbaru?.id === programId ? terbaru : query.data;

  const [ubahProgram, setUbahProgram] = useState(false);
  /** null = modal tertutup; `tahapan: null` = tambah baru */
  const [formTahapan, setFormTahapan] = useState<{
    tahapan: TahapanRekrutmen | null;
  } | null>(null);
  const [mengurutkan, setMengurutkan] = useState(false);

  const terapkan = useCallback(
    ({ program, peringatan }: HasilTahapan) => {
      setTerbaru(program);
      peringatan.forEach((pesan) =>
        toast.warning("Periksa jumlah peserta", pesan),
      );
    },
    [toast],
  );

  const hapusTahapan = useDeleteConfirm<TahapanRekrutmen>({
    onDelete: async (row) => terapkan(await deleteTahapan(programId, row.id)),
    successMessage: (row) => `Tahapan "${row.nama}" berhasil dihapus`,
    errorMessage: () => "Tahapan gagal dihapus",
  });

  const tahapan = data?.tahapan;
  const pindahkan = useCallback(
    async (index: number, arah: -1 | 1) => {
      if (!tahapan) return;
      const tujuan = index + arah;
      if (tujuan < 0 || tujuan >= tahapan.length) return;

      const ids = tahapan.map((item) => item.id);
      [ids[index], ids[tujuan]] = [ids[tujuan], ids[index]];

      setMengurutkan(true);
      try {
        terapkan(await reorderTahapan(programId, ids));
      } catch (caught) {
        toast.error("Urutan tahapan gagal disimpan", (caught as Error).message);
      } finally {
        setMengurutkan(false);
      }
    },
    [tahapan, programId, terapkan, toast],
  );

  const ubahTahapan = useCallback(
    (row: TahapanRekrutmen) => setFormTahapan({ tahapan: row }),
    [],
  );

  if (!data) {
    return (
      <DetailPageState
        query={query}
        resource="program rekrutmen"
        backHref={REKRUTMEN_PATH}
        backLabel="Kembali ke daftar Rekrutmen"
      />
    );
  }

  const melebihi = data.tahapan.filter((item) => item.melebihiSebelumnya);
  const tingkatLolos =
    data.pesertaAwal && data.lolosAkhir !== null
      ? (data.lolosAkhir / data.pesertaAwal) * 100
      : null;

  // tahapan tepat sebelum yang sedang diisi, untuk peringatan di form
  const sebelumnyaUntukForm = (() => {
    if (!formTahapan) return null;
    if (!formTahapan.tahapan)
      return data.tahapan[data.tahapan.length - 1] ?? null;
    const index = data.tahapan.findIndex(
      (item) => item.id === formTahapan.tahapan?.id,
    );
    return index > 0 ? data.tahapan[index - 1] : null;
  })();

  const tombolTambah = (
    <Button
      icon={Plus}
      disabled={mengurutkan}
      onClick={() => setFormTahapan({ tahapan: null })}
    >
      Tambah Tahapan
    </Button>
  );

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Rekrutmen", href: REKRUTMEN_PATH },
          { label: data.nama },
        ]}
      />

      <PageHeader
        title={data.nama}
        action={
          <Button
            size="lg"
            variant="secondary"
            icon={Pencil}
            onClick={() => setUbahProgram(true)}
          >
            Ubah Program
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryStatCard
          label="Total Biaya"
          value={formatRupiah(data.totalBiaya)}
          icon={Wallet}
        />
        <SummaryStatCard
          label="Tahapan"
          value={formatNumber(data.jumlahTahapan)}
          icon={ListOrdered}
        />
        <SummaryStatCard
          label="Peserta Awal"
          value={
            data.pesertaAwal === null
              ? "-"
              : `${formatNumber(data.pesertaAwal)} Orang`
          }
          icon={Users}
          hint="Peserta tahapan pertama"
        />
        <SummaryStatCard
          label="Lolos Akhir"
          value={
            data.lolosAkhir === null
              ? "-"
              : `${formatNumber(data.lolosAkhir)} Orang`
          }
          icon={UserCheck}
          hint={
            tingkatLolos !== null
              ? `${formatPersen(tingkatLolos)} dari peserta awal`
              : "Peserta tahapan terakhir"
          }
        />
      </div>

      {/* sebelumnya dirangkai jadi satu baris deskripsi; dipisah supaya mudah dipindai, sama dengan detail Assessment */}
      <Card padding="roomy">
        <CardHeader title="Informasi Program" />
        <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Info label="Tahun">{data.tahun}</Info>
          <Info label="Bidang">{data.bidangLabel ?? "Belum diisi"}</Info>
          <Info label="Entitas Tujuan">{data.entitas ?? "Belum diisi"}</Info>
          <Info label="Vendor">{data.vendor ?? "-"}</Info>
          <Info label="Dibebankan ke">{data.bebanEntity ?? "Head Office"}</Info>
          {data.keterangan && (
            <Info label="Keterangan" className="sm:col-span-2 lg:col-span-3">
              <span className="whitespace-pre-line">{data.keterangan}</span>
            </Info>
          )}
        </dl>
      </Card>

      {data.tahapan.length === 0 ? (
        <Card padding="roomy">
          <EmptyState
            icon={ListOrdered}
            title="Belum ada tahapan seleksi"
            description="Tambahkan tahapan satu per satu sesuai urutannya, mis. Seleksi Administrasi, Psikotes, lalu Wawancara."
            action={tombolTambah}
          />
        </Card>
      ) : (
        <>
          <Card padding="roomy">
            <CardHeader
              title="Penyusutan Peserta"
              description="Jumlah peserta di tiap tahapan, dari tahap pertama sampai terakhir"
            />
            <div className="mt-4">
              <FunnelPesertaChart tahapan={data.tahapan} />
            </div>
          </Card>

          <Card padding="roomy">
            <CardHeader
              title="Tahapan Seleksi"
              description="Gunakan tombol panah untuk mengubah urutan tahapan."
              action={tombolTambah}
            />

            {melebihi.length > 0 && (
              <Alert tone="warning" className="mt-4">
                Peserta tahap{" "}
                {melebihi.map((item) => `"${item.nama}"`).join(", ")} lebih
                banyak dari tahap sebelumnya. Periksa kembali angkanya bila
                tidak disengaja.
              </Alert>
            )}

            <div className="mt-4">
              <TahapanTable
                tahapan={data.tahapan}
                busy={mengurutkan}
                onMove={pindahkan}
                onEdit={ubahTahapan}
                onDelete={hapusTahapan.ask}
              />
            </div>
          </Card>
        </>
      )}

      {ubahProgram && (
        <ProgramFormModal
          program={data}
          tahunAwal={data.tahun}
          onClose={() => setUbahProgram(false)}
          onSaved={(saved) => {
            setUbahProgram(false);
            setTerbaru({ ...data, ...saved });
          }}
        />
      )}

      {formTahapan && (
        <TahapanFormModal
          programId={programId}
          tahapan={formTahapan.tahapan}
          sebelumnya={sebelumnyaUntukForm}
          onClose={() => setFormTahapan(null)}
          onSaved={(hasil) => {
            setFormTahapan(null);
            terapkan(hasil);
          }}
        />
      )}

      <ConfirmDialog
        open={hapusTahapan.target !== null}
        title={`Hapus tahapan "${hapusTahapan.target?.nama}"?`}
        description="Tahapan beserta jumlah peserta dan biayanya akan dihapus. Urutan tahapan lain dirapikan otomatis."
        impact={
          hapusTahapan.target
            ? [
                {
                  label: "Peserta",
                  value: formatNumber(hapusTahapan.target.peserta),
                },
                {
                  label: "Biaya",
                  value: formatRupiah(hapusTahapan.target.biaya),
                },
              ]
            : undefined
        }
        confirmLabel="Hapus"
        variant="danger"
        loading={hapusTahapan.deleting}
        onConfirm={hapusTahapan.confirm}
        onCancel={hapusTahapan.cancel}
      />
    </div>
  );
}
