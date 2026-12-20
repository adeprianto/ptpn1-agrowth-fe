"use client";

import { Award, BookOpenCheck, Briefcase, Clock } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { DetailPageState } from "@/components/shared/DetailPageState";
import { MetricCard } from "@/components/shared/MetricCard";
import { useAsyncData } from "@/hooks/useAsyncData";
import {
  formatWorkingPeriod,
  formatNumber,
  formatDate,
  joinOrDash,
} from "@/lib/format";
import { getEmployeeDetail } from "../api/pegawai";
import { levelBodLabel, type PegawaiDetail as Pegawai } from "../model/pegawai";
import { kompetensiDummy } from "./pegawaiDetailDummyData";
import { PegawaiProfileHeader } from "./PegawaiProfileHeader";
import { InfoListCard, type InfoItem } from "./InfoListCard";
import { RiwayatPelatihanTable } from "./RiwayatPelatihanTable";
import { ProfilKompetensiCard } from "./ProfileKompetensiCard";

interface DetailPegawaiProps {
  id: string;
}

function buildPersonalInfoItems(pegawai: Pegawai): InfoItem[] {
  return [
    {
      label: "Tempat, Tanggal Lahir",
      value: joinOrDash(
        [pegawai.tempatLahir, pegawai.tanggalLahir && formatDate(pegawai.tanggalLahir)],
        ", ",
      ),
    },
    {
      label: "Usia · Jenis Kelamin",
      value: joinOrDash([
        pegawai.usia !== null ? `${pegawai.usia} Tahun` : null,
        pegawai.jenisKelamin,
      ]),
    },
    {
      label: "Pendidikan Terakhir",
      value: joinOrDash([pegawai.pendidikan, pegawai.jurusan]),
    },
  ];
}

function buildEmploymentInfoItems(pegawai: Pegawai): InfoItem[] {
  return [
    {
      label: "Status Kepegawaian",
      value: joinOrDash([pegawai.status, pegawai.penugasan]),
    },
    {
      label: "Employee Group / Subgroup",
      value: joinOrDash([pegawai.employeeGroup, pegawai.employeeSubgroup], " / "),
    },
    {
      label: "Job Group / Job Function",
      value: joinOrDash([pegawai.jobGroup, pegawai.jobFunction], " / "),
    },
    {
      label: "Entity",
      value: joinOrDash([
        pegawai.penempatanNama,
        pegawai.penempatanInduk,
        pegawai.komoditas,
      ]),
    },
    {
      label: "Status KSO",
      value: pegawai.ksoNonKso ?? "-",
    },
    {
      label: "Person Grade · Gol. PHDP",
      value: joinOrDash([pegawai.personGrade, pegawai.golonganPhdp]),
    },
    {
      label: "Tanggal Acuan Masa Kerja",
      value: formatDate(pegawai.tanggalAcuanMasaKerja),
    },
    {
      label: "Tanggal Pensiun",
      value: formatDate(pegawai.tanggalPensiun),
    },
  ];
}

export function DetailPegawai({ id }: DetailPegawaiProps) {
  const query = useAsyncData((signal) => getEmployeeDetail(id, signal), { deps: [id] });
  const pegawai = query.data;

  if (!pegawai) {
    return (
      <DetailPageState
        query={query}
        resource="pegawai"
        backHref="/dashboard/pegawai"
        backLabel="Kembali ke daftar Pegawai"
      />
    );
  }

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Pegawai", href: "/dashboard/pegawai" },
          { label: pegawai.nama },
        ]}
      />

      <PegawaiProfileHeader
        nama={pegawai.nama}
        nik={pegawai.nik}
        jabatan={pegawai.jabatan}
        penempatanNama={pegawai.penempatanNama}
        penempatanInduk={pegawai.penempatanInduk}
        backHref="/dashboard/pegawai"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Masa Kerja"
          value={formatWorkingPeriod(pegawai.tanggalAcuanMasaKerja)}
          icon={Clock}
        />
        <MetricCard
          label="Pelatihan Diikuti"
          value={`${pegawai.pelatihanDiikuti} Kali`}
          icon={Award}
        />
        <MetricCard
          label="Total Jam Pelatihan"
          value={`${formatNumber(pegawai.totalJamPelatihan)} Jam`}
          icon={BookOpenCheck}
        />
        <MetricCard
          label="Level Jabatan"
          value={levelBodLabel(pegawai.levelBod)}
          icon={Briefcase}
        />
      </div>

      <RiwayatPelatihanTable rows={pegawai.riwayatPelatihan} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <InfoListCard
            title="Informasi Pribadi"
            items={buildPersonalInfoItems(pegawai)}
          />
          <InfoListCard
            title="Informasi Kepegawaian"
            items={buildEmploymentInfoItems(pegawai)}
          />
        </div>

        {/* data contoh: master kompetensi dan penilaian belum ada di backend */}
        <ProfilKompetensiCard
          standarJabatan={pegawai.jabatan ?? "-"}
          rows={kompetensiDummy}
        />
      </div>
    </div>
  );
}
