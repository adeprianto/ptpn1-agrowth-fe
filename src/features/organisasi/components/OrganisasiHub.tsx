"use client";

import { useEffect, useState } from "react";
import {
  Briefcase,
  Flag,
  GitBranch,
  Landmark,
  Network,
  Layers,
} from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { HubCard, type HubCardProps } from "@/components/shared/HubCard";
import { PageHeader } from "@/components/shared/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { formatNumber } from "@/lib/format";
import { canManageHeadOffice, type Role } from "@/types/auth";
import { getRegionalSummary } from "../api/regional";
import { getHeadOffice } from "../api/headOffice";
import { getPositionTitleCount } from "../api/masterData";
import { getDepartmentCount } from "../api/departemen";

interface HubCardData extends HubCardProps {
  id: string;
  /** Kartu hanya tampil untuk tier ini */
  roles?: Role[];
}

/** undefined = masih dimuat, null = gagal dimuat */
interface HubStats {
  karyawanHo?: number | null;
  regional?: number | null;
  unit?: number | null;
  jabatan?: number | null;
  departemen?: number | null;
}

export function OrganisasiHub() {
  const { user } = useAuth();
  const [stats, setStats] = useState<HubStats>({});
  const canManageHo = canManageHeadOffice(user);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const failed = (patch: HubStats) => () => {
      if (!signal.aborted) setStats((prev) => ({ ...prev, ...patch }));
    };

    // tiap sumber dipasang terpisah supaya satu yang gagal tidak
    // menghilangkan angka kartu lain
    getRegionalSummary(signal)
      .then((s) =>
        setStats((prev) => ({
          ...prev,
          regional: s.totalRegional,
          unit: s.totalUnit,
        })),
      )
      .catch(failed({ regional: null, unit: null }));

    // Head Office hanya bisa diakses akun HO
    if (canManageHo) {
      getHeadOffice(signal)
        .then((ho) =>
          setStats((prev) => ({ ...prev, karyawanHo: ho.jumlahKaryawan })),
        )
        .catch(failed({ karyawanHo: null }));
    }

    getPositionTitleCount(signal)
      .then((total) => setStats((prev) => ({ ...prev, jabatan: total })))
      .catch(failed({ jabatan: null }));

    getDepartmentCount(signal)
      .then((total) => setStats((prev) => ({ ...prev, departemen: total })))
      .catch(failed({ departemen: null }));

    return () => controller.abort();
  }, [canManageHo]);

  // stat null = HubCard menampilkan skeleton memuat
  const stat = (value: number | null | undefined, suffix: string) =>
    value === undefined
      ? null
      : value === null
        ? "Gagal dimuat"
        : `${formatNumber(value)} ${suffix}`;

  const hubCards: HubCardData[] = [
    {
      id: "head-office",
      href: "/dashboard/organisasi/head-office",
      icon: Landmark,
      title: "Head Office",
      desc: "Kantor pusat PTPN 1 - ringkasan dan daftar karyawan yang ditempatkan di HO.",
      stat: stat(stats.karyawanHo, "Karyawan"),
      colorClass: "bg-slate-200 text-slate-700",
      roles: ["HO"],
    },
    {
      id: "regional",
      href: "/dashboard/organisasi/regional",
      icon: Flag,
      title: "Regional",
      desc: "Kelola wilayah regional di bawah Head Office, termasuk kepala regional dan ringkasan SDM-nya.",
      stat: stat(stats.regional, "Regional"),
      colorClass: "bg-primary-100 text-primary-700",
      roles: ["HO", "REGIONAL"],
    },
    {
      id: "unit",
      href: "/dashboard/organisasi/unit",
      icon: Network,
      title: "Unit",
      desc: "Kebun dan pabrik di seluruh wilayah kerja, dikelompokkan per regional dan komoditas.",
      stat: stat(stats.unit, "Unit"),
      colorClass: "bg-secondary-100 text-secondary-700",
    },
    {
      id: "jabatan",
      href: "/dashboard/organisasi/jabatan",
      icon: Briefcase,
      title: "Master Jabatan",
      desc: "Daftar jabatan beserta Job Group, Job Function, dan Level BOD.",
      stat: stat(stats.jabatan, "Jabatan"),
      colorClass: "bg-tertiary-100 text-tertiary-700",
    },
    {
      id: "struktur",
      href: "/dashboard/organisasi/struktur",
      icon: GitBranch,
      title: "Struktur Organisasi",
      desc: "Visualisasi hierarki organisasi dari Head Office sampai Unit dalam bentuk pohon interaktif.",
      stat: "3 Tingkat",
      colorClass: "bg-primary-100 text-primary-700",
    },
    {
      id: "departemen",
      href: "/dashboard/organisasi/departemen",
      icon: Layers,
      title: "Struktur Departemen",
      desc: "Susunan direktorat, divisi, bagian dan seterusnya di dalam tiap entity (HO, Regional, Unit).",
      stat: stat(stats.departemen, "Departemen"),
      colorClass: "bg-secondary-100 text-secondary-700",
    },
  ];

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Organisasi" },
        ]}
      />

      <PageHeader
        title="Organisasi"
        description="Kelola struktur organisasi PTPN 1 - wilayah kerja, jabatan, dan hierarkinya."
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {hubCards
          .filter(
            (card) =>
              user.isAdmin || !card.roles || card.roles.includes(user.role),
          )
          .map((card) => (
            <HubCard key={card.id} {...card} />
          ))}
      </div>
    </div>
  );
}
