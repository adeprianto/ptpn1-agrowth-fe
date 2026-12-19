"use client";

import { useMemo, useState } from "react";
import {
  CalendarCheck,
  Clock,
  ListChecks,
  Settings2,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "cn";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { DataContohNotice } from "@/components/shared/DataContohNotice";
import { KhususHeadOffice } from "@/components/shared/KhususHeadOffice";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import {
  Alert,
  ButtonLink,
  Card,
  CardHeader,
  Field,
  SegmentedControl,
  Select,
  Skeleton,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatNumber, formatRupiah } from "@/lib/format";
import { getKonsolidasiBudaya, getProgramBudayaList } from "../api/budaya";
import {
  BULAN_OPTIONS,
  DAFTAR_PROGRAM_PATH,
  daftarTahunProgram,
  filterKonsolidasiAwal,
  KELOMPOK_OPTIONS,
  labelPeriode,
  MASTER_PROGRAM_PATH,
  PILIHAN_TAMPILAN_KONSOLIDASI,
  PROGRAM_BUDAYA_PATH,
  tahunAwal,
  type FilterKonsolidasiBudaya,
  type KelompokProgram,
  type KonsolidasiBudaya as DataKonsolidasi,
  type TampilanKonsolidasiBudaya,
} from "../model/budaya";
import { KonsolidasiBudayaPerEntity } from "./KonsolidasiBudayaPerEntity";
import { KonsolidasiBudayaPerProgram } from "./KonsolidasiBudayaPerProgram";

/**
 * Konsolidasi Program Budaya (Head Office / admin): rangkuman laporan semua
 * entity dalam rentang bulan, per entity atau per program.
 */
export function KonsolidasiBudaya() {
  return (
    <KhususHeadOffice modul="konsolidasi program budaya">
      <KonsolidasiIsi />
    </KhususHeadOffice>
  );
}

function KonsolidasiIsi() {
  const programs = useAsyncData(getProgramBudayaList);
  const tahunTersedia = useMemo(
    () => daftarTahunProgram(programs.data ?? []),
    [programs.data],
  );

  const [filterDipilih, setFilterDipilih] =
    useState<FilterKonsolidasiBudaya | null>(null);
  const filter =
    filterDipilih ?? filterKonsolidasiAwal(tahunAwal(tahunTersedia));
  const [tampilan, setTampilan] = useState<TampilanKonsolidasiBudaya>("entity");
  // data lama tetap tampil selama memuat ulang, supaya tabel tidak berkedip
  const [terakhir, setTerakhir] = useState<DataKonsolidasi | null>(null);

  const { loading, error } = useAsyncData(
    (signal) =>
      getKonsolidasiBudaya(filter, signal).then((hasil) => {
        setTerakhir(hasil);
        return hasil;
      }),
    { deps: [JSON.stringify(filter)], enabled: programs.data !== null },
  );

  const data = terakhir;
  const total = data?.total;
  const opsiTahun = (
    tahunTersedia.length > 0 ? tahunTersedia : [filter.tahun]
  ).map((value) => ({ value: String(value), label: String(value) }));

  function ubah(perubahan: Partial<FilterKonsolidasiBudaya>) {
    const baru = { ...filter, ...perubahan };
    // rentang tetap sah: bulan yang tidak diubah ikut menyesuaikan
    if (baru.bulanDari > baru.bulanSampai) {
      if (perubahan.bulanDari) baru.bulanSampai = baru.bulanDari;
      else baru.bulanDari = baru.bulanSampai;
    }
    setFilterDipilih(baru);
  }

  return (
    <div className="space-y-4">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Program Budaya", href: PROGRAM_BUDAYA_PATH },
          { label: "Konsolidasi" },
        ]}
      />

      <PageHeader
        title="Konsolidasi Program Budaya"
        description="Laporan kegiatan budaya dari Head Office dan semua Regional dalam rentang bulan yang dipilih."
        action={
          <div className="flex flex-wrap gap-2">
            <ButtonLink href={DAFTAR_PROGRAM_PATH} size="lg" icon={ListChecks}>
              Daftar Program
            </ButtonLink>
            <ButtonLink
              href={MASTER_PROGRAM_PATH}
              size="lg"
              variant="secondary"
              icon={Settings2}
            >
              Master Program
            </ButtonLink>
          </div>
        }
      />

      <DataContohNotice bagian="Konsolidasi program budaya" />

      <Card>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Tahun" htmlFor="konsolidasi-tahun">
            <Select
              id="konsolidasi-tahun"
              value={String(filter.tahun)}
              options={opsiTahun}
              onChange={(event) =>
                setFilterDipilih({
                  ...filterKonsolidasiAwal(Number(event.target.value)),
                  kelompok: filter.kelompok,
                })
              }
            />
          </Field>
          <Field label="Bulan dari" htmlFor="konsolidasi-bulan-dari">
            <Select
              id="konsolidasi-bulan-dari"
              value={String(filter.bulanDari)}
              options={BULAN_OPTIONS}
              onChange={(event) =>
                ubah({ bulanDari: Number(event.target.value) })
              }
            />
          </Field>
          <Field label="Bulan sampai" htmlFor="konsolidasi-bulan-sampai">
            <Select
              id="konsolidasi-bulan-sampai"
              value={String(filter.bulanSampai)}
              options={BULAN_OPTIONS}
              onChange={(event) =>
                ubah({ bulanSampai: Number(event.target.value) })
              }
            />
          </Field>
          <Field label="Kelompok program" htmlFor="konsolidasi-kelompok">
            <Select
              id="konsolidasi-kelompok"
              value={filter.kelompok ?? ""}
              options={[{ value: "", label: "Semua" }, ...KELOMPOK_OPTIONS]}
              onChange={(event) =>
                ubah({
                  kelompok: (event.target.value || null) as KelompokProgram | null,
                })
              }
            />
          </Field>
        </div>
      </Card>

      {(programs.error || error) && (
        <Alert tone="error">
          Gagal memuat konsolidasi program budaya: {programs.error ?? error}
        </Alert>
      )}

      {/* lima kartu baru muat sebaris di layar sangat lebar */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        <SummaryStatCard
          loading={loading}
          label="Kegiatan Dilaporkan"
          value={total ? formatNumber(total.jumlahKegiatan) : "-"}
          hint={total ? `${formatNumber(total.jumlahLaporan)} laporan entity` : undefined}
          icon={CalendarCheck}
        />
        <SummaryStatCard
          loading={loading}
          label="Total Peserta"
          value={total ? `${formatNumber(total.jumlahPeserta)} Peserta` : "-"}
          icon={Users}
        />
        <SummaryStatCard
          loading={loading}
          label="Karyawan Terlibat"
          value={total ? `${formatNumber(total.jumlahKaryawan)} Orang` : "-"}
          hint="Satu orang dihitung sekali"
          icon={UserCheck}
        />
        <SummaryStatCard
          loading={loading}
          label="Jam Formal Learning"
          value={total ? `${formatNumber(total.totalJam)} Jam` : "-"}
          icon={Clock}
        />
        <SummaryStatCard
          loading={loading}
          label="Total Biaya"
          value={total ? formatRupiah(total.totalBiaya) : "-"}
          icon={Wallet}
        />
      </div>

      <Card padding="roomy">
        <CardHeader
          title={`Laporan ${tampilan === "entity" ? "per Entity" : "per Program"}`}
          description={labelPeriode(data?.filter ?? filter)}
        />
        <SegmentedControl
          className="mt-4 sm:w-80"
          columns={2}
          options={PILIHAN_TAMPILAN_KONSOLIDASI}
          value={tampilan}
          onChange={setTampilan}
        />

        <div className={cn("mt-4", loading && data && "opacity-60")}>
          {data ? (
            tampilan === "entity" ? (
              <KonsolidasiBudayaPerEntity data={data} />
            ) : (
              <KonsolidasiBudayaPerProgram data={data} />
            )
          ) : (
            !error && <Skeleton className="h-96 rounded-2xl" />
          )}
        </div>
        {data && (
          <p className="mt-3 text-xs text-slate-500">
            Karyawan di tiap baris dihitung unik di baris itu, jadi jumlah
            per baris bisa lebih besar dari total karyawan terlibat.
          </p>
        )}
      </Card>
    </div>
  );
}
