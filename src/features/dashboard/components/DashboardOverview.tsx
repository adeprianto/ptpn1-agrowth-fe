"use client";

import { useMemo, useState } from "react";
import { Alert } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getDashboard } from "../api/dashboard";
import { buildDashboard } from "../model/buildDashboard";
import { DashboardDataProvider } from "./DashboardDataContext";
import { DashboardHeading } from "./DashboardHeading";
import { DashboardSkeleton } from "./DashboardSkeleton";
import { DashboardSection } from "./DashboardSection";
import { DashboardCard } from "./DashboardCard";
import { ExecutiveSummary } from "./ExecutiveSummary";
import { BudgetCategoryPanel } from "./BudgetCategoryPanel";
import { RegionalCostChart } from "./charts/RegionalCostChart";
import { DevelopmentCostTrendChart } from "./charts/DevelopmentCostTrendChart";
import { ParticipantTypeChart } from "./charts/ParticipantTypeChart";
import { RegionalParticipantsChart } from "./charts/RegionalParticipantsChart";
import { TrainingHourChart } from "./charts/TrainingHourChart";
import { CompetencyHourChart } from "./charts/CompetencyHourChart";
import { CompetencyMatrixTable } from "./charts/CompetencyMatrixTable";
import {
  ParticipantLevelMatrix,
  TrainingHourLevelMatrix,
} from "./charts/LevelMatrixTable";
import {
  ParticipantTrendChart,
  TrainingHourTrendChart,
} from "./charts/LevelTrendChart";

export function DashboardOverview() {
  const [tahun, setTahun] = useState(() => new Date().getFullYear());
  const { data, loading, error } = useAsyncData(
    (signal) => getDashboard(tahun, signal),
    { deps: [tahun] },
  );
  const model = useMemo(() => (data ? buildDashboard(data) : null), [data]);
  const tahunOptions = data?.years ?? [tahun];

  return (
    <div className="space-y-10">
      <DashboardHeading
        systemName="Sistem Pengembangan SDM"
        description="Ringkasan eksekutif biaya, peserta, dan jam pembelajaran pengembangan SDM di seluruh wilayah kerja PTPN 1."
        meta={
          model
            ? `Tahun Anggaran ${model.TAHUN_ANGGARAN} · ${model.ENTITIES.length} entitas (HO & Regional)`
            : `Tahun Anggaran ${tahun}`
        }
        action={
          <select
            value={tahun}
            onChange={(event) => setTahun(Number(event.target.value))}
            aria-label="Pilih tahun anggaran"
            className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white/40"
          >
            {tahunOptions.map((year) => (
              <option key={year} value={year} className="text-slate-900">
                {year}
              </option>
            ))}
          </select>
        }
      />

      {error && <Alert tone="error">Gagal memuat dashboard: {error}</Alert>}
      {!model && loading && <DashboardSkeleton />}

      {model?.ENTITIES.length === 0 && (
        <Alert tone="warning">
          Akun ini belum terhubung ke Head Office atau Regional, jadi belum ada
          data dashboard yang bisa ditampilkan.
        </Alert>
      )}

      {model && model.ENTITIES.length > 0 && (
        <DashboardDataProvider value={model}>
          {/* 1. Ringkasan eksekutif */}
          <DashboardSection
            eyebrow="Overview"
            title="Ringkasan Eksekutif"
            description="Konsolidasi biaya, kepesertaan, dan jam pembelajaran seluruh HO dan regional."
          >
            <ExecutiveSummary />
          </DashboardSection>

          {/* 2. Realisasi biaya */}
          <DashboardSection
            eyebrow="Program Pengembangan"
            title="Realisasi Biaya Pengembangan SDM"
            description="Rincian realisasi biaya pengembangan SDM berdasarkan regional, tren bulanan, dan kategori RKAP."
          >
            <DashboardCard
              title="Biaya Pengembangan SDM Per-Region"
              subtitle="Menampilkan perbandingan total biaya yang dialokasikan"
            >
              <RegionalCostChart />
            </DashboardCard>

            <DashboardCard
              title="Tren Biaya Pengembangan SDM"
              subtitle="Melihat kenaikan/penurunan biaya per bulan atau akumulasi sampai bulan ini"
            >
              <DevelopmentCostTrendChart />
            </DashboardCard>

            <BudgetCategoryPanel />
          </DashboardSection>

          {/* 3. Kepesertaan */}
          <DashboardSection
            eyebrow="SDM"
            title="Cakupan & Demografi Peserta"
            description="Pemetaan sebaran peserta berdasarkan level jabatan BOD per regional serta perbandingan klasifikasi Karpim dan Karpel."
          >
            <DashboardCard
              title="Peserta Per-Regional"
              subtitle="Perbandingan peserta Karpim dan Karpel di tiap regional"
            >
              <ParticipantTypeChart />
            </DashboardCard>

            <DashboardCard
              title="Tren Peserta Pelatihan"
              subtitle="Perkembangan RKAP dan realisasi peserta per bulan atau akumulasi sampai bulan ini"
            >
              <ParticipantTrendChart />
            </DashboardCard>

            <DashboardCard
              title="Distribusi Peserta Berdasarkan Level BOD"
              subtitle="Komposisi jenjang struktural kepemimpinan dan teknis di masing-masing regional"
            >
              <RegionalParticipantsChart />
            </DashboardCard>

            <DashboardCard
              title="Matrix Capaian per Level BOD & Regional"
              subtitle="Jumlah peserta per level BOD di tiap regional"
            >
              <ParticipantLevelMatrix />
            </DashboardCard>
          </DashboardSection>

          {/* 4. Jam pembelajaran */}
          <DashboardSection
            eyebrow="Jam Pembelajaran"
            title="Efektivitas & Realisasi Jam Pembelajaran"
            description="Komparasi pemenuhan RKAP jam pembelajaran SDM per level BOD di regional."
          >
            <DashboardCard
              title="Jam Pembelajaran"
              subtitle="RKAP dan realisasi jam pembelajaran antar regional"
            >
              <TrainingHourChart />
            </DashboardCard>

            <DashboardCard
              title="Tren Jam Pembelajaran"
              subtitle="Perkembangan RKAP dan realisasi jam pembelajaran per bulan atau akumulasi sampai bulan ini"
            >
              <TrainingHourTrendChart />
            </DashboardCard>

            <DashboardCard
              title="Matrix Jam Pembelajaran per Level BOD & Regional"
              subtitle="Realisasi jam pembelajaran per level BOD di tiap regional"
            >
              <TrainingHourLevelMatrix />
            </DashboardCard>

            <DashboardCard
              title="Jam Pembelajaran per Bidang Kompetensi"
              subtitle="RKAP dan realisasi jam pembelajaran di tiap bidang kompetensi"
            >
              <CompetencyHourChart />
            </DashboardCard>

            <DashboardCard
              title="Matrix Jam Pembelajaran per Bidang & Level BOD"
              subtitle="Realisasi jam pembelajaran tiap bidang kompetensi per level BOD"
            >
              <CompetencyMatrixTable />
            </DashboardCard>
          </DashboardSection>
        </DashboardDataProvider>
      )}
    </div>
  );
}
