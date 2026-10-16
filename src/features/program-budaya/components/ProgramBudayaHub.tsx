"use client";

import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { HubCard } from "@/components/shared/HubCard";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatNumber } from "@/lib/format";
import { getProgramBudayaList } from "../api/budaya";
import { KELOMPOK_PROGRAM, tampilanProgram } from "../model/budaya";

/**
 * Halaman awal Program Budaya: pilih programnya dulu, baru masuk ke daftar
 * kegiatan program itu. Pola yang sama dengan hub Organisasi, hanya saja
 * kartunya berasal dari master program di backend.
 */
export function ProgramBudayaHub() {
  const { data, error } = useAsyncData(getProgramBudayaList);

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Program Budaya" }]}
      />

      <PageHeader
        title="Program Budaya"
        description="Pilih program untuk melihat kegiatannya, menambah kegiatan baru, atau mengisi laporan entity."
      />

      {error && <Alert tone="error">Gagal memuat program budaya: {error}</Alert>}

      {!data && !error && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-400 sm:p-10">
          Memuat program budaya...
        </div>
      )}

      {data?.length === 0 && (
        <Alert tone="info">Belum ada program budaya yang terdaftar.</Alert>
      )}

      {KELOMPOK_PROGRAM.map((kelompok) => {
        const programs = data?.filter((program) => program.kelompok === kelompok.value) ?? [];
        if (programs.length === 0) return null;

        return (
          <section key={kelompok.value} className="space-y-3">
            <div>
              <h2 className="text-base font-semibold text-slate-800">{kelompok.label}</h2>
              <p className="text-sm text-slate-500">{kelompok.desc}</p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {programs.map((program) => {
                const tampilan = tampilanProgram(program.nama);

                return (
                  <HubCard
                    key={program.id}
                    href={`/dashboard/program-budaya/program/${program.id}`}
                    icon={tampilan.icon}
                    title={program.nama}
                    desc={tampilan.desc}
                    stat={`${formatNumber(program.jumlahKegiatan)} Kegiatan`}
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
