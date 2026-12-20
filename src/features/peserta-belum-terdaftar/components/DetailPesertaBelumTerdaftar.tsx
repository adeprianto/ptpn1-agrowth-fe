"use client";

import { useState } from "react";
import Link from "next/link";
import { Award, BookOpenCheck, Link2, Pencil, UserPlus } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { DetailPageState } from "@/components/shared/DetailPageState";
import { MetricCard } from "@/components/shared/MetricCard";
import { Alert, Badge, Button, ButtonLink } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatNumber } from "@/lib/format";
import { InfoListCard, type InfoItem } from "@/features/pegawai/components/InfoListCard";
import { PegawaiProfileHeader } from "@/features/pegawai/components/PegawaiProfileHeader";
import { RiwayatPelatihanTable } from "@/features/pegawai/components/RiwayatPelatihanTable";
import { getPesertaBelumTerdaftar } from "../api/peserta";
import {
  daftarkanPegawaiHref,
  PESERTA_BELUM_TERDAFTAR_HREF,
  STATUS_PESERTA,
  type PesertaBelumTerdaftar,
} from "../model/peserta";
import { PesertaBelumTerdaftarModal } from "./PesertaBelumTerdaftarModal";

interface DetailPesertaBelumTerdaftarProps {
  id: string;
}

function buildInfoItems(peserta: PesertaBelumTerdaftar): InfoItem[] {
  return [
    { label: "No SAP", value: peserta.sap ?? "-" },
    { label: "Nama", value: peserta.nama ?? "-" },
    {
      label: "Jenis Kelamin",
      value: peserta.jenisKelamin === "L" ? "Laki-laki" : peserta.jenisKelamin === "P" ? "Perempuan" : "-",
    },
    { label: "Jabatan", value: peserta.jabatan ?? "-" },
    { label: "Level BOD", value: peserta.levelBod ?? "-" },
    { label: "Entity", value: peserta.entityNama ?? "-" },
  ];
}

/**
 * Detail satu peserta yang belum ada di data karyawan: data isiannya dan
 * riwayat pelatihan (laporan PSDM + angkatan PLDP), setara detail pegawai.
 */
export function DetailPesertaBelumTerdaftar({ id }: DetailPesertaBelumTerdaftarProps) {
  const query = useAsyncData((signal) => getPesertaBelumTerdaftar(id, signal), { deps: [id] });
  const [editing, setEditing] = useState(false);
  const peserta = query.data;

  if (!peserta) {
    return (
      <DetailPageState
        query={query}
        resource="peserta"
        backHref={PESERTA_BELUM_TERDAFTAR_HREF}
        backLabel="Kembali ke daftar Peserta Belum Terdaftar"
      />
    );
  }

  const status = STATUS_PESERTA[peserta.status];

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Peserta Belum Terdaftar", href: PESERTA_BELUM_TERDAFTAR_HREF },
          { label: peserta.nama ?? (peserta.sap ? `No SAP ${peserta.sap}` : "Tanpa nama") },
        ]}
      />

      <PegawaiProfileHeader
        nama={peserta.nama}
        nik={peserta.sap ? `No SAP ${peserta.sap}` : "Tanpa No SAP"}
        jabatan={peserta.jabatan}
        penempatanNama={peserta.entityNama ?? ""}
        penempatanInduk={null}
        backHref={PESERTA_BELUM_TERDAFTAR_HREF}
        backLabel="Kembali ke daftar Peserta Belum Terdaftar"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <Badge tone={status.tone}>{status.label}</Badge>
          {peserta.status === "incomplete" && <span>Belum diisi: {peserta.belumDiisi.join(", ")}</span>}
        </div>
        {peserta.status !== "resolved" && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" icon={Pencil} onClick={() => setEditing(true)}>
              Lengkapi Data
            </Button>
            <ButtonLink href={daftarkanPegawaiHref(peserta.id)} icon={UserPlus}>
              Daftarkan sebagai Pegawai
            </ButtonLink>
          </div>
        )}
      </div>

      {peserta.karyawan && (
        <Alert tone="success" title="Sudah terhubung ke data karyawan">
          Riwayat pelatihannya kini tercatat atas nama{" "}
          <Link href={`/dashboard/pegawai/${peserta.karyawan.id}`} className="font-medium underline">
            <Link2 className="mr-1 inline h-3.5 w-3.5" />
            {peserta.karyawan.nik} · {peserta.karyawan.nama}
          </Link>
          .
        </Alert>
      )}

      {/* data isian di kiri (yang dilengkapi di halaman ini), angka dan riwayat di kanan */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <InfoListCard title="Data Peserta" items={buildInfoItems(peserta)} />

        <div className="min-w-0 space-y-5 lg:col-span-2">
          <div className="grid grid-cols-2 gap-4">
            <MetricCard label="Pelatihan Diikuti" value={`${formatNumber(peserta.totalPelatihan)} Kali`} icon={Award} />
            <MetricCard
              label="Total Jam Pelatihan"
              value={`${formatNumber(peserta.totalJamPelatihan)} Jam`}
              icon={BookOpenCheck}
            />
          </div>
          <RiwayatPelatihanTable rows={peserta.riwayat} />
        </div>
      </div>

      <PesertaBelumTerdaftarModal
        pesertaId={editing ? peserta.id : null}
        onClose={() => setEditing(false)}
        onSaved={query.refresh}
      />
    </div>
  );
}
