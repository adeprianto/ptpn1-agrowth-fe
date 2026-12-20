"use client";

import { useMemo, useState } from "react";
import { LayoutDashboard, Settings2 } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { HubCard } from "@/components/shared/HubCard";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert, ButtonLink, Field, Select } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAuth } from "@/hooks/useAuth";
import { formatNumber } from "@/lib/format";
import { getProgramBudayaList } from "../api/budaya";
import {
  breadcrumbProgramBudaya,
  daftarTahunProgram,
  KELOMPOK_PROGRAM,
  KONSOLIDASI_BUDAYA_PATH,
  MASTER_PROGRAM_PATH,
  programPath,
  tahunAwal,
  tampilanProgram,
} from "../model/budaya";
import { canManageHeadOffice } from "@/types/auth";

/**
 * Halaman awal Program Budaya: pilih tahun, lalu programnya, baru masuk ke
 * daftar aktivitas program itu. Programnya dikelola Head Office di halaman
 * master; nama berganti tiap tahun, kelompoknya tetap tiga.
 */
export function ProgramBudayaHub() {
  const { user } = useAuth();
  const canManageHo = canManageHeadOffice(user);
  const { data, error } = useAsyncData(getProgramBudayaList);
  const [tahunDipilih, setTahunDipilih] = useState<number | null>(null);

  const tahunTersedia = useMemo(() => daftarTahunProgram(data ?? []), [data]);
  const tahun = tahunDipilih ?? tahunAwal(tahunTersedia);
  const programTahunIni =
    data?.filter((program) => program.tahun === tahun) ?? [];

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={
          canManageHo
            ? [
                ...breadcrumbProgramBudaya(false),
                { label: "Daftar Program" },
              ]
            : [
                { label: "Dashboard", href: "/dashboard" },
                { label: "Program Budaya" },
              ]
        }
      />

      <PageHeader
        title="Program Budaya"
        description={
          canManageHo
            ? "Pilih program untuk melihat aktivitasnya, menambah aktivitas baru, atau melihat laporan regional."
            : "Pilih program untuk melihat aktivitasnya dan mengisi laporan regional Anda."
        }
        action={
          canManageHo && (
            <div className="flex flex-wrap gap-2">
              <ButtonLink
                href={KONSOLIDASI_BUDAYA_PATH}
                size="lg"
                icon={LayoutDashboard}
              >
                Konsolidasi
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
          )
        }
      />

      {tahunTersedia.length > 1 && (
        <Field label="Tahun" htmlFor="hub-tahun" className="max-w-40">
          <Select
            id="hub-tahun"
            value={String(tahun)}
            options={tahunTersedia.map((value) => ({
              value: String(value),
              label: String(value),
            }))}
            onChange={(event) => setTahunDipilih(Number(event.target.value))}
          />
        </Field>
      )}

      {error && (
        <Alert tone="error">Gagal memuat program budaya: {error}</Alert>
      )}

      {!data && !error && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 sm:p-10">
          Memuat program budaya...
        </div>
      )}

      {data && programTahunIni.length === 0 && (
        <Alert tone="info" title={`Belum ada program budaya tahun ${tahun}`}>
          {canManageHo ? (
            <>
              Daftarkan dulu program tahun ini di master program.{" "}
              <ButtonLink href={MASTER_PROGRAM_PATH} variant="ghost" size="sm">
                Buka Master Program
              </ButtonLink>
            </>
          ) : (
            "Program tahun ini belum didaftarkan Head Office."
          )}
        </Alert>
      )}

      {KELOMPOK_PROGRAM.map((kelompok) => {
        const programs = programTahunIni.filter(
          (program) => program.kelompok === kelompok.value,
        );
        if (programs.length === 0) return null;

        return (
          <section key={kelompok.value} className="space-y-3">
            <div>
              <h2 className="text-base font-semibold text-slate-800">
                {kelompok.label}
              </h2>
              <p className="text-sm text-slate-500">{kelompok.desc}</p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {programs.map((program) => {
                const tampilan = tampilanProgram(
                  program.nama,
                  program.kelompok,
                );

                return (
                  <HubCard
                    headingLevel={3}
                    key={program.id}
                    href={programPath(program.id)}
                    icon={tampilan.icon}
                    title={program.nama}
                    desc={tampilan.desc}
                    stat={`${formatNumber(program.jumlahKegiatan)} Aktivitas`}
                    colorClass={tampilan.colorClass}
                  />
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
