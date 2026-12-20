"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  Cake,
  ChevronLeft,
  Fingerprint,
  GraduationCap,
  Home,
  Layers,
  type LucideIcon,
  MapPin,
  MapPinned,
  Pencil,
  Phone,
  Sprout,
  Trash2,
  User,
} from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DetailPageState } from "@/components/shared/DetailPageState";
import { Badge, Button, ButtonLink, Card, CardHeader, TruncatedText } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { deleteParticipant, getParticipant } from "../../api/onboardingApi";
import { ONBOARDING_CRUMBS, onboardingRoutes } from "../../routes";
import type { ParticipantDetail } from "../../types/onboarding";
import { formatDate, TOTAL_PHASES } from "../../utils/phase";
import { PhaseStepBar } from "../shared/PhaseStepBar";
import { RecruitmentBadge } from "../shared/RecruitmentBadge";
import { PlacementModal } from "./PlacementModal";
import { ProgressStepper } from "./ProgressStepper";

function getInitials(nama: string): string {
  return nama
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

interface InfoItem {
  icon: LucideIcon;
  label: string;
  value: string | null;
}

/** Kartu daftar label–nilai; pola sama dengan kartu informasi di detail Pegawai. */
function InfoCard({ title, badge, items }: { title: string; badge?: string; items: InfoItem[] }) {
  return (
    <Card>
      <CardHeader
        title={title}
        action={badge && <Badge tone="amber">{badge}</Badge>}
      />
      <dl className="mt-4 space-y-4">
        {items.map((item) => (
          <div key={item.label} className="flex items-start gap-3">
            <item.icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <div className="min-w-0">
              <dt className="text-xs text-slate-500">{item.label}</dt>
              <dd className="break-words text-sm font-medium text-slate-800">{item.value || "-"}</dd>
            </div>
          </div>
        ))}
      </dl>
    </Card>
  );
}

/** Kartu asal CKP di bagian atas: jabatan & entitas lama (internal) atau asal rekrutmen (eksternal). */
function OriginCard({ ckp }: { ckp: ParticipantDetail }) {
  if (ckp.recruitment_source.value === "eksternal") {
    return (
      <Card>
        <CardHeader title="Asal (eksternal)" description="Peserta rekrutmen dari luar perusahaan" />
        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-500">Asal rekrutmen</dt>
            <dd className="mt-0.5 text-base font-semibold text-slate-900">{ckp.recruitment_origin ?? "-"}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Bidang saat ini</dt>
            <dd className="mt-0.5 text-base font-semibold text-slate-900">{ckp.current_field?.label ?? "-"}</dd>
          </div>
        </dl>
      </Card>
    );
  }

  const o = ckp.origin;
  const cells = [
    { label: "Jabatan sebelumnya", value: o?.position_title?.name },
    { label: "Entitas asal", value: o?.entity?.name },
    { label: "Regional", value: o?.regional?.name },
    { label: "Komoditas", value: o?.commodity },
    { label: "Bidang sebelumnya", value: ckp.previous_field?.label },
  ];

  return (
    <Card>
      <CardHeader
        title="Asal (internal)"
        description={
          ckp.employee_id
            ? "Data disalin dari profil pegawai saat CKP didaftarkan"
            : "Pegawai tidak ditemukan di master, data asal diisi manual"
        }
        action={
          ckp.employee_id && (
            <Link
              href={`/dashboard/pegawai/${ckp.employee_id}`}
              className="flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline"
            >
              Lihat profil pegawai
              <ArrowUpRight aria-hidden className="h-4 w-4" />
            </Link>
          )
        }
      />
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 lg:grid-cols-5">
        {cells.map((cell) => (
          <div key={cell.label} className="min-w-0">
            <dt className="text-xs text-slate-500">{cell.label}</dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-900">
              <TruncatedText className="block">{cell.value ?? "-"}</TruncatedText>
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

interface CkpDetailProps {
  id: number;
}

export function CkpDetail({ id }: CkpDetailProps) {
  const router = useRouter();
  const query = useAsyncData(async (signal) => (await getParticipant(id, signal)).data, { deps: [id] });
  const [editing, setEditing] = useState(false);
  // hasil simpan lokasi langsung dipakai, tanpa memuat ulang seluruh halaman
  const [saved, setSaved] = useState<ParticipantDetail | null>(null);
  const ckp = saved ?? query.data;

  const hapus = useDeleteConfirm<ParticipantDetail>({
    onDelete: async (row) => {
      await deleteParticipant(row.id);
    },
    onSuccess: () => router.push(onboardingRoutes.pesertaList(ckp?.batch?.id)),
    successMessage: (row) => `CKP "${row.nama_lengkap}" berhasil dihapus`,
    errorMessage: () => "CKP gagal dihapus",
  });

  if (!ckp) {
    return (
      <DetailPageState
        query={query}
        resource="CKP"
        backHref={onboardingRoutes.pesertaList()}
        backLabel="Kembali ke daftar CKP"
      />
    );
  }

  const step = ckp.progress.filter((p) => p.locations.some((l) => l.sequence === 1)).length;
  const listHref = onboardingRoutes.pesertaList(ckp.batch?.id);

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          ...ONBOARDING_CRUMBS,
          { label: "Calon Karyawan Pimpinan", href: listHref },
          { label: ckp.nama_lengkap },
        ]}
      />

      {/* Kepala profil: pola sama dengan detail Pegawai */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex min-w-0 items-center gap-4">
          <Link
            href={listHref}
            aria-label="Kembali ke daftar CKP"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-300 text-slate-500 hover:bg-slate-100"
          >
            <ChevronLeft className="h-4 w-4" />
          </Link>
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-50 text-lg font-semibold text-primary-800">
            {getInitials(ckp.nama_lengkap)}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">{ckp.nama_lengkap}</h1>
              <RecruitmentBadge source={ckp.recruitment_source.value} />
            </div>
            <p className="text-sm tabular-nums text-slate-500">NIK SAP {ckp.nik_sap}</p>
            <p className="text-sm text-slate-500">{ckp.batch?.name ?? "Tanpa batch"}</p>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-end gap-4 sm:w-auto">
          <div className="w-full sm:w-64">
            <p className="mb-1.5 text-xs text-slate-500">Progress onboarding</p>
            <PhaseStepBar step={step} />
          </div>
          <div className="flex gap-2">
            <ButtonLink href={onboardingRoutes.pesertaEdit(ckp.id)} variant="outline" icon={Pencil}>
              Edit data
            </ButtonLink>
            <Button variant="outline" icon={Trash2} onClick={() => hapus.ask(ckp)}>
              Hapus
            </Button>
          </div>
        </div>
      </div>

      <OriginCard ckp={ckp} />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Progress Onboarding"
            description={`${step} dari ${TOTAL_PHASES} tahap terisi · jadwal mengikuti batch`}
            action={
              <Button variant="outline" icon={MapPinned} onClick={() => setEditing(true)}>
                Ubah lokasi
              </Button>
            }
          />
          <div className="mt-5">
            <ProgressStepper phases={ckp.progress} />
          </div>
        </Card>

        <div className="space-y-5">
          <InfoCard
            title="Data diri"
            items={[
              {
                icon: User,
                label: "Jenis kelamin · Umur",
                value: [ckp.jenis_kelamin === "L" ? "Laki-laki" : "Perempuan", ckp.umur !== null ? `${ckp.umur} tahun` : null]
                  .filter(Boolean)
                  .join(" · "),
              },
              // data impor bisa belum punya kelahiran, agama, dan strata; kosong tampil "-"
              {
                icon: Cake,
                label: "Tempat, tanggal lahir",
                value: [ckp.tempat_lahir, ckp.tanggal_lahir ? formatDate(ckp.tanggal_lahir) : null].filter(Boolean).join(", ") || null,
              },
              { icon: BookOpen, label: "Agama", value: ckp.agama?.label ?? null },
            ]}
          />
          <InfoCard
            title="Pendidikan dan bidang"
            items={[
              { icon: GraduationCap, label: "Strata · Jurusan", value: [ckp.strata?.label, ckp.jurusan].filter(Boolean).join(" · ") || null },
              { icon: Building2, label: "Universitas", value: ckp.universitas },
              { icon: Layers, label: "Bidang sebelumnya", value: ckp.previous_field?.label ?? null },
              { icon: Sprout, label: "Bidang saat ini", value: ckp.current_field?.label ?? null },
            ]}
          />
          <InfoCard
            title="Kontak"
            badge="Data sensitif"
            items={[
              { icon: Fingerprint, label: "NIK (KTP)", value: ckp.nik },
              { icon: Phone, label: "Nomor HP", value: ckp.phone },
              { icon: MapPin, label: "Alamat KTP", value: ckp.ktp_address },
              { icon: Home, label: "Alamat domisili", value: ckp.domicile_address },
            ]}
          />
        </div>
      </div>

      {editing && (
        <PlacementModal open onClose={() => setEditing(false)} detail={ckp} onSaved={setSaved} />
      )}

      <ConfirmCkpDelete
        target={hapus.target}
        deleting={hapus.deleting}
        onConfirm={hapus.confirm}
        onCancel={hapus.cancel}
      />
    </div>
  );
}

/** Dialog hapus CKP; dipakai di halaman detail dan daftar CKP. */
export function ConfirmCkpDelete({
  target,
  deleting,
  onConfirm,
  onCancel,
}: {
  target: { nama_lengkap: string; nik_sap: string } | null;
  deleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <ConfirmDialog
      open={target !== null}
      title={`Hapus ${target?.nama_lengkap ?? "CKP"}?`}
      description="CKP ini beserta lokasi semua tahapnya (Field Learning sampai pengangkatan) dihapus permanen."
      impact={target ? [{ label: "NIK SAP", value: target.nik_sap }] : undefined}
      confirmLabel="Hapus CKP"
      variant="danger"
      loading={deleting}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
