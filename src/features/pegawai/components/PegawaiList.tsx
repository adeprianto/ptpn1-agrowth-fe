"use client";

import { Building2, Factory, Landmark, Plus, Users } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import {
  filterList,
  filterText,
  useServerDataTable,
} from "@/components/shared/data-table";
import { Alert, ButtonLink } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAuth } from "@/hooks/useAuth";
import { formatNumber } from "@/lib/format";
import { PegawaiTable } from "./PegawaiTable";
import {
  getEmployeeFilterOptions,
  getEmployeeList,
  getEmployeeSummary,
  type PegawaiSortKey,
} from "../api/pegawai";
import type { Pegawai } from "../model/pegawai";

export function PegawaiList() {
  const { user } = useAuth();
  const { tableState, rows, total, loading, error } = useServerDataTable<Pegawai>({
    fetcher: ({ filters, search, sort, direction, page, perPage }, signal) =>
      // id kolom di tabel = nama parameter sort/filter di backend
      getEmployeeList(
        {
          // kotak cari utama: nama atau NIK
          search,
          posisi: filterText(filters.posisi),
          regionalIds: filterList(filters.regional),
          entityIds: filterList(filters.entity),
          operasional: filterList(filters.operasional),
          jobGroupIds: filterList(filters.job_group),
          jobFunctionIds: filterList(filters.job_function),
          levelBod: filterList(filters.level),
          golonganPhdp: filterList(filters.golongan_phdp),
          personGrade: filterList(filters.person_grade),
          sort: sort as PegawaiSortKey | undefined,
          direction,
          page,
          perPage,
        },
        signal,
      ).then((res) => ({
        rows: res.rows,
        total: res.meta?.total ?? res.rows.length,
      })),
  });

  // Ringkasan + isi checklist filter cukup diambil sekali
  const summaryQuery = useAsyncData(getEmployeeSummary);
  const optionsQuery = useAsyncData(getEmployeeFilterOptions);
  const summary = summaryQuery.data;
  const summaryLoading = summaryQuery.loading && !summary;

  return (
    <div className="space-y-4">
      <Breadcrumb
        items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Pegawai" }]}
      />

      <PageHeader
        title="Pegawai"
        description={
          // selain admin, backend hanya mengirim pegawai di entity akun (EmployeeController::scopeToUser)
          user.isAdmin
            ? "Seluruh pegawai PTPN1 di Head Office, regional, dan unit"
            : `Pegawai yang ditempatkan di ${user.officeName}`
        }
        action={
          <ButtonLink href="/dashboard/pegawai/create" size="lg" icon={Plus}>
            Tambah Pegawai
          </ButtonLink>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <SummaryStatCard
          label="Total Pegawai"
          value={formatNumber(summary?.totalKaryawan)}
          icon={Users}
          loading={summaryLoading}
        />
        <SummaryStatCard
          label="Head Office"
          value={formatNumber(summary?.totalHo)}
          icon={Landmark}
          loading={summaryLoading}
        />
        <SummaryStatCard
          label="Regional"
          value={formatNumber(summary?.totalRegional)}
          icon={Building2}
          loading={summaryLoading}
        />
        <SummaryStatCard
          label="Unit"
          value={formatNumber(summary?.totalUnit)}
          icon={Factory}
          loading={summaryLoading}
        />
      </div>

      {summaryQuery.error && (
        <Alert tone="error">Gagal memuat ringkasan pegawai: {summaryQuery.error}</Alert>
      )}
      {optionsQuery.error && (
        <Alert tone="error">
          Gagal memuat pilihan filter kolom: {optionsQuery.error}. Pencarian nama atau NIK tetap bisa dipakai.
        </Alert>
      )}
      {error && <Alert tone="error">Gagal memuat data pegawai: {error}</Alert>}

      <PegawaiTable
        rows={rows}
        rowCount={total}
        tableState={tableState}
        loading={loading}
        options={optionsQuery.data}
      />
    </div>
  );
}
