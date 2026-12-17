"use client";

import { useState } from "react";
import { Banknote, ClipboardCheck, Landmark, Wallet } from "lucide-react";
import { cn } from "cn";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { KhususHeadOffice } from "@/components/shared/KhususHeadOffice";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import {
  Alert,
  Card,
  CardHeader,
  Field,
  SegmentedControl,
  Select,
  Skeleton,
  useToast,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAuth } from "@/hooks/useAuth";
import { formatRupiah } from "@/lib/format";
import type {
  RkapBudgetEntity,
  RkapBudgetPeriod,
  RkapBudgetSummary,
} from "@/types/api/rkap-budget";
import {
  getKonsolidasi,
  getPeriode,
  hapusPerpanjangan,
} from "../api/anggaranApi";
import { ANGGARAN_RKAP_PATH, tahunOptions } from "../model/anggaran";
import {
  PILIHAN_JENIS,
  PILIHAN_TAMPILAN,
  statistikPengisian,
  type JenisKonsolidasi,
  type TampilanKonsolidasi,
} from "../model/konsolidasi";
import { KonsolidasiPerEntity } from "./KonsolidasiPerEntity";
import { KonsolidasiPerKategori } from "./KonsolidasiPerKategori";
import { PeriodePengisianCard } from "./PeriodePengisianCard";
import { PerpanjanganModal } from "./PerpanjanganModal";
import { BarisPerbandingan, KeteranganTabel } from "./tableKonsolidasi";

interface Muatan {
  summary: RkapBudgetSummary;
  periode: RkapBudgetPeriod;
}

/**
 * Halaman Konsolidasi Anggaran RKAP (admin / Head Office saja): ringkasan
 * anggaran semua entity, kelengkapan pengisian, perbandingan dengan tahun
 * lalu, serta pengaturan periode pengisian dan buka ulang per entity.
 *
 * Nilai anggaran di sini read-only; untuk mengubahnya, admin membuka halaman
 * isian lewat tombol "Lihat / ubah" (tidak boleh ada dua tempat mengedit nilai).
 */
export default function KonsolidasiAnggaran() {
  return (
    <KhususHeadOffice modul="konsolidasi anggaran RKAP">
      <KonsolidasiIsi />
    </KhususHeadOffice>
  );
}

function KonsolidasiIsi() {
  const { user } = useAuth();
  const toast = useToast();
  const tahunIni = new Date().getFullYear();

  const [tahun, setTahun] = useState(tahunIni);
  const [bandingkanAktif, setBandingkanAktif] = useState(true);
  const [tampilan, setTampilan] = useState<TampilanKonsolidasi>("entity");
  const [jenis, setJenis] = useState<JenisKonsolidasi>("all");
  const [muatan, setMuatan] = useState<Muatan | null>(null);
  const [bukaUlang, setBukaUlang] = useState<RkapBudgetEntity | null>(null);
  const [dicabut, setDicabut] = useState<RkapBudgetEntity | null>(null);
  const [mencabut, setMencabut] = useState(false);

  const {
    loading,
    error,
    refresh: muatUlang,
  } = useAsyncData(
    (signal) =>
      Promise.all([
        getKonsolidasi(tahun, signal),
        getPeriode(tahun, signal),
      ]).then(([summary, periode]) => {
        // data lama tetap tampil selama memuat ulang, supaya tabel tidak berkedip
        setMuatan({ summary, periode });
        return summary;
      }),
    { deps: [tahun, user.id] },
  );

  const tampil = muatan?.summary.year === tahun ? muatan : null;
  const summary = tampil?.summary ?? null;
  const tahunLalu = tahun - 1;
  const adaDataLalu = summary?.previous_totals.all != null;
  const bandingkan = bandingkanAktif && adaDataLalu;
  const statistik = summary ? statistikPengisian(summary) : null;

  async function cabut() {
    if (!dicabut) return;
    setMencabut(true);

    try {
      await hapusPerpanjangan(tahun, dicabut.id);
      toast.success(`Perpanjangan ${dicabut.name} dicabut`);
      setDicabut(null);
      muatUlang();
    } catch (caught) {
      toast.error("Gagal mencabut perpanjangan", (caught as Error).message);
    } finally {
      setMencabut(false);
    }
  }

  const perbandingan = (sekarang: number | null, lalu: number | null) =>
    bandingkan && summary ? (
      <BarisPerbandingan
        sekarang={sekarang}
        lalu={lalu}
        tahunLalu={summary.previous_year}
      />
    ) : undefined;

  return (
    <div className="space-y-4">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Anggaran RKAP", href: ANGGARAN_RKAP_PATH },
          { label: "Konsolidasi" },
        ]}
      />

      <PageHeader
        title="Konsolidasi Anggaran RKAP"
        description="Ringkasan anggaran Head Office dan semua Regional, kelengkapan pengisian, dan perbandingan dengan tahun lalu. Nilai anggaran diubah lewat halaman Anggaran RKAP."
      />

      {/* Filter ------------------------------------------------------------- */}
      <Card>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Tahun Anggaran">
            <Select
              value={String(tahun)}
              options={tahunOptions(tahunIni)}
              onChange={(event) => setTahun(Number(event.target.value))}
            />
          </Field>
          <div className="flex flex-col justify-end gap-1 sm:col-span-1 lg:col-span-2">
            <label
              className={cn(
                "flex min-h-10 items-center gap-2 text-sm",
                adaDataLalu
                  ? "cursor-pointer text-slate-700"
                  : "cursor-not-allowed text-slate-400",
              )}
            >
              <input
                type="checkbox"
                className="h-4 w-4 cursor-pointer rounded accent-primary-600 disabled:cursor-not-allowed"
                checked={bandingkan}
                disabled={!adaDataLalu}
                onChange={(event) => setBandingkanAktif(event.target.checked)}
              />
              Bandingkan dengan anggaran {tahunLalu}
            </label>
            {summary && !adaDataLalu && (
              <p className="text-xs text-slate-500">
                Belum ada anggaran {tahunLalu} untuk dibandingkan.
              </p>
            )}
          </div>
        </div>
      </Card>

      {error && (
        <Alert tone="error">Gagal memuat konsolidasi anggaran: {error}</Alert>
      )}

      <PeriodePengisianCard
        tahun={tahun}
        periode={tampil?.periode ?? null}
        error={error}
        onChanged={muatUlang}
        onCabut={setDicabut}
      />

      {/* Ringkasan ---------------------------------------------------------- */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryStatCard
          label={`Total Konsolidasi ${tahun}`}
          value={summary ? formatRupiah(summary.totals.all) : "-"}
          hint="Semua entity, LPP + Non-LPP"
          icon={Wallet}
          loading={loading && !summary}
          footer={perbandingan(
            summary?.totals.all ?? null,
            summary?.previous_totals.all ?? null,
          )}
        />
        <SummaryStatCard
          label="Anggaran LPP"
          value={summary ? formatRupiah(summary.totals.lpp) : "-"}
          hint="Penyelenggara LPP"
          icon={Landmark}
          loading={loading && !summary}
          footer={perbandingan(
            summary?.totals.lpp ?? null,
            summary?.previous_totals.lpp ?? null,
          )}
        />
        <SummaryStatCard
          label="Anggaran Non-LPP"
          value={summary ? formatRupiah(summary.totals.non_lpp) : "-"}
          hint="Non-LPP atau tanpa penyelenggara"
          icon={Banknote}
          loading={loading && !summary}
          footer={perbandingan(
            summary?.totals.non_lpp ?? null,
            summary?.previous_totals.non_lpp ?? null,
          )}
        />
        <SummaryStatCard
          label="Entity Sudah Mengisi"
          value={
            statistik
              ? `${statistik.mengisi} dari ${statistik.jumlahEntity}`
              : "-"
          }
          hint={
            statistik
              ? `${statistik.lengkap} entity terisi lengkap (${summary?.total_cells} sel)`
              : undefined
          }
          icon={ClipboardCheck}
          loading={loading && !summary}
        />
      </div>

      {/* Tabel -------------------------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader
          title={`Anggaran ${tahun} ${tampilan === "entity" ? "per Entity" : "per Kategori"}`}
          description={
            tampilan === "entity"
              ? 'Total setahun tiap entity. Buka "Lihat / ubah" untuk mengubah nilai di halaman isian.'
              : "Total setahun tiap kategori RKAP untuk setiap entity."
          }
        />
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SegmentedControl
            className="sm:w-80"
            columns={2}
            options={PILIHAN_TAMPILAN}
            value={tampilan}
            onChange={setTampilan}
          />
          {tampilan === "kategori" && (
            <SegmentedControl
              className="sm:w-96"
              columns={3}
              options={PILIHAN_JENIS}
              value={jenis}
              onChange={setJenis}
            />
          )}
        </div>

        <div className={cn("mt-4", loading && summary && "opacity-60")}>
          {tampil ? (
            tampilan === "entity" ? (
              <KonsolidasiPerEntity
                summary={tampil.summary}
                periode={tampil.periode}
                bandingkan={bandingkan}
                onBukaUlang={setBukaUlang}
                onCabut={setDicabut}
              />
            ) : (
              <KonsolidasiPerKategori
                summary={tampil.summary}
                jenis={jenis}
                bandingkan={bandingkan}
              />
            )
          ) : loading ? (
            <Skeleton className="h-96 rounded-2xl" />
          ) : null}
        </div>
        {summary && (
          <KeteranganTabel bandingkan={bandingkan} tahunLalu={tahunLalu} />
        )}
      </Card>

      <PerpanjanganModal
        tahun={tahun}
        entity={bukaUlang}
        // perpanjangan yang sudah lewat diubah, bukan dibuat baru (satu per entity per tahun)
        perpanjangan={
          tampil?.periode.extensions.find(
            (item) => item.entity.id === bukaUlang?.id,
          ) ?? null
        }
        onClose={() => setBukaUlang(null)}
        onSaved={() => {
          setBukaUlang(null);
          muatUlang();
        }}
      />

      <ConfirmDialog
        open={dicabut !== null}
        title={`Cabut perpanjangan ${dicabut?.name ?? ""}?`}
        description={`${dicabut?.name ?? "Regional"} tidak bisa lagi mengubah anggaran ${tahun} kecuali periode pengisian masih dibuka.`}
        confirmLabel="Cabut"
        cancelLabel="Batal"
        variant="danger"
        loading={mencabut}
        onConfirm={cabut}
        onCancel={() => setDicabut(null)}
      />
    </div>
  );
}
