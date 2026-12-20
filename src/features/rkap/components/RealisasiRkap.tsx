"use client";

import { useState, type ReactNode } from "react";
import { Clock, UserCheck, Users, Wallet } from "lucide-react";
import { cn } from "cn";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import { TABLE_HEAD_CLASS } from "@/components/shared/data-table";
import { Alert, Badge, Card, CardHeader, DownloadButton, Field, Select } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAuth } from "@/hooks/useAuth";
import { BULAN_PANJANG, formatNumber, formatRupiah } from "@/lib/format";
import type {
  RkapCategoryRealization,
  RkapGroup,
  RkapParticipantStats,
  RkapBudgetFilter,
  RkapPeriod,
} from "@/types/api/rkap";
import { downloadLaporanLm, getRealisasiRkap } from "../api/rkap";

const JENIS_ANGGARAN_OPTIONS: { value: RkapBudgetFilter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "lpp", label: "LPP" },
  { value: "non_lpp", label: "Non-LPP" },
];

const BULAN_OPTIONS = BULAN_PANJANG.map((nama, index) => ({ value: String(index + 1), label: nama }));

const PERIODE_OPTIONS: { value: RkapPeriod; label: string }[] = [
  { value: "cumulative", label: "Kumulatif (Januari s/d bulan terpilih)" },
  { value: "monthly", label: "Bulan terpilih saja" },
];

const KELOMPOK_LABEL: Record<RkapGroup, string> = {
  PSDM: "PSDM",
  NON_PSDM: "Non-PSDM",
};

/**
 * Asal data tiap kategori, supaya jelas angka mana yang dicatat di halaman
 * mana. `null` = belum ada form pencatatannya.
 */
function sumberKategori(kategori: RkapCategoryRealization): string | null {
  if (kategori.code === "PSDM-PLDP") return "Dari halaman PLDP";
  if (kategori.code === "BUDAYA") return "Dari laporan Program Budaya";
  if (kategori.code === "ASSESSMENT") return "Dari halaman Assessment";
  if (kategori.code === "ONBOARDING") return "Dari biaya CKL & Field Learning di halaman Onboarding";
  if (kategori.code === "REKRUTMEN") return "Dari halaman Rekrutmen";
  if (kategori.input_mode === "training_selected") return "Dari laporan PSDM";
  if (kategori.input_mode === "training_derived") return "Otomatis dari biaya perjalanan dinas laporan";
  return null;
}

/**
 * Halaman Realisasi RKAP: biaya per kategori RKAP beserta peserta dan jam
 * pembelajarannya, gabungan laporan PSDM, angkatan PLDP, Program Budaya,
 * Assessment, biaya Onboarding (CKL & Field Learning), dan Rekrutmen.
 *
 * Anggaran diisi di halaman Anggaran RKAP; kolom Anggaran / Sisa mengikuti
 * rentang bulan dan jenis anggaran (LPP / Non-LPP) yang dipilih. Akun Unit
 * tidak melihat anggaran, jadi kolomnya selalu "-".
 */
export default function RealisasiRkap() {
  const { user } = useAuth();
  const sekarang = new Date();
  const [tahun, setTahun] = useState(sekarang.getFullYear());
  const [bulan, setBulan] = useState(sekarang.getMonth() + 1);
  const [periode, setPeriode] = useState<RkapPeriod>("cumulative");
  const [penanggungId, setPenanggungId] = useState("");
  const [jenisAnggaran, setJenisAnggaran] = useState<RkapBudgetFilter>("all");

  const { data, loading, error } = useAsyncData(
    (signal) => getRealisasiRkap({ tahun, bulan, periode, penanggungId, jenisAnggaran }, signal),
    { deps: [tahun, bulan, periode, penanggungId, jenisAnggaran] },
  );

  const filters = data?.filters;
  const totals = data?.totals;
  // Akun Regional / Unit hanya mendapat satu pilihan: regionalnya sendiri.
  const bisaKonsolidasi = (filters?.budget_entities.length ?? 0) > 1;
  const penanggungOptions = (filters?.budget_entities ?? []).map((entity) => ({
    value: String(entity.id),
    label: entity.name,
  }));
  const tahunOptions = (filters?.years ?? [tahun]).map((year) => ({ value: String(year), label: String(year) }));
  const namaPeriode =
    periode === "monthly"
      ? `${BULAN_PANJANG[bulan - 1]} ${tahun}`
      : `Januari–${BULAN_PANJANG[bulan - 1]} ${tahun}`;
  const namaPenanggung = filters?.budget_entity_name ?? "Konsolidasi PTPN 1";
  const bulanSingkat = BULAN_PANJANG[bulan - 1].slice(0, 3);
  const labelAnggaran = periode === "monthly" ? `Anggaran ${bulanSingkat}` : `Anggaran s/d ${bulanSingkat}`;

  // Laporan LM: hanya admin yang memilih entitas; akun lain selalu entitasnya sendiri (Unit ikut Regionalnya).
  const entitasLm = user.isAdmin
    ? (penanggungId ? namaPenanggung : null)
    : user.role === "UNIT"
      ? (penanggungOptions[0]?.label ?? user.officeName)
      : user.officeName;

  const kelompok = (["PSDM", "NON_PSDM"] as RkapGroup[]).map((group) => ({
    group,
    rows: data?.categories.filter((kategori) => kategori.group === group) ?? [],
  }));

  return (
    <div className="space-y-4">
      <Breadcrumb items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Realisasi RKAP" }]} />

      <PageHeader
        title="Realisasi RKAP"
        description="Biaya, peserta, dan jam pembelajaran per kategori RKAP."
        action={
          <DownloadButton
            size="lg"
            align="end"
            onDownload={() => downloadLaporanLm(tahun, user.isAdmin ? penanggungId : "", entitasLm ?? "")}
            loadingLabel="Menyiapkan laporan..."
            // diukur di server lokal untuk HO dan Regional 2 tahun 2026
            estimate="biasanya 20–40 detik"
            successDetail={`Laporan LM ${entitasLm} ${tahun}.xlsx`}
            errorTitle="Laporan LM gagal diunduh"
            // laporan LM selalu setahun penuh: filter bulan, periode, dan jenis anggaran tidak dipakai
            // diawali "Laporan LM" supaya tidak terbaca sebagai periode filter di bawahnya
            hint={`Laporan LM: ${entitasLm}, Januari–Desember ${tahun}`}
            disabledReason={entitasLm ? undefined : "Pilih Penanggung Biaya (HO atau Regional) untuk mengunduh"}
          >
            Unduh Laporan LM (.xlsx)
          </DownloadButton>
        }
      />

      {/* Filter ------------------------------------------------------------- */}
      <Card>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Tahun Anggaran">
            <Select
              value={String(tahun)}
              options={tahunOptions}
              onChange={(event) => setTahun(Number(event.target.value))}
            />
          </Field>
          {/* Periode dulu: ia menentukan arti pilihan bulan di sebelahnya */}
          <Field label="Periode">
            <Select
              value={periode}
              options={PERIODE_OPTIONS}
              onChange={(event) => setPeriode(event.target.value as RkapPeriod)}
            />
          </Field>
          <Field label={periode === "monthly" ? "Bulan" : "Sampai Bulan"}>
            <Select
              value={String(bulan)}
              options={BULAN_OPTIONS}
              onChange={(event) => setBulan(Number(event.target.value))}
            />
          </Field>
          <Field label="Penanggung Biaya">
            <Select
              value={bisaKonsolidasi ? penanggungId : (penanggungOptions[0]?.value ?? "")}
              disabled={!bisaKonsolidasi}
              placeholder={bisaKonsolidasi ? "Konsolidasi PTPN 1" : undefined}
              options={penanggungOptions}
              onChange={(event) => setPenanggungId(event.target.value)}
            />
          </Field>
          <Field label="Jenis Anggaran">
            <Select
              value={jenisAnggaran}
              options={JENIS_ANGGARAN_OPTIONS}
              onChange={(event) => setJenisAnggaran(event.target.value as RkapBudgetFilter)}
            />
          </Field>
        </div>
      </Card>

      {error && <Alert tone="error">Gagal memuat realisasi RKAP: {error}</Alert>}

      {/* anggaran tidak dibuka untuk akun Unit, jadi "belum diisi" akan menyesatkan */}
      {totals && totals.budget === null && (user.isAdmin || user.role !== "UNIT") && (
        <Alert tone="info">
          Anggaran RKAP {tahun}
          {jenisAnggaran === "all" ? "" : jenisAnggaran === "lpp" ? " LPP" : " Non-LPP"} belum diisi
          untuk {namaPenanggung}, jadi kolom Anggaran dan Sisa Anggaran ditampilkan &quot;-&quot;.
          Realisasi tetap tercatat dari setiap laporan.
        </Alert>
      )}

      {/* Ringkasan ---------------------------------------------------------- */}
      <div>
        <p className="mb-2 text-sm font-medium text-slate-500">
          {namaPenanggung} · {namaPeriode}
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryStatCard
            label="Total Realisasi Biaya"
            value={totals ? formatRupiah(totals.realized) : "-"}
            hint={totals?.budget ? `dari anggaran ${formatRupiah(totals.budget)}` : undefined}
            icon={Wallet}
            loading={loading}
          />
          <SummaryStatCard
            label="Total Jam Pembelajaran"
            value={totals ? `${formatNumber(totals.learning_hours)} Jam` : "-"}
            hint="Jam-orang seluruh keikutsertaan"
            icon={Clock}
            loading={loading}
          />
          <SummaryStatCard
            label="Total Keikutsertaan"
            value={totals ? `${formatNumber(totals.participations)} Peserta` : "-"}
            hint="Dihitung setiap kali ikut kegiatan"
            icon={Users}
            loading={loading}
          />
          <SummaryStatCard
            label="Karyawan Terlibat"
            value={totals ? `${formatNumber(totals.unique_employees)} Orang` : "-"}
            hint="Satu orang dihitung sekali"
            icon={UserCheck}
            loading={loading}
          />
        </div>
      </div>

      {/* 1. Per kategori ---------------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader
          title="Realisasi per Kategori RKAP"
          description="Biaya perjalanan dinas dicatat terpisah tanpa peserta, supaya orang dan jam tidak terhitung dua kali"
        />
        <ReportTable
          className="mt-5"
          minWidth="min-w-[960px]"
          headers={[
            { label: "No", className: "w-12" },
            { label: "Kategori RKAP" },
            { label: labelAnggaran, align: "right" },
            { label: "Realisasi Biaya", align: "right" },
            { label: "Sisa Anggaran", align: "right" },
            { label: "Kegiatan", align: "right" },
            { label: "Keikutsertaan", align: "right" },
            { label: "Karyawan Unik", align: "right" },
            { label: "Jam Pembelajaran", align: "right" },
          ]}
          loading={loading && !data}
          failed={Boolean(error)}
        >
          {kelompok.map(({ group, rows }) => (
            <KelompokRows key={group} label={KELOMPOK_LABEL[group]} rows={rows} startIndex={group === "PSDM" ? 0 : kelompok[0].rows.length} />
          ))}
          {totals && (
            <tr className="border-t-2 border-slate-300 bg-slate-50 font-semibold text-slate-800">
              <td className="px-4 py-3" colSpan={2}>
                Total {namaPenanggung}
              </td>
              <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(totals.budget)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(totals.realized)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(totals.remaining)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{formatNumber(totals.activities)}</td>
              <StatCells stats={totals} />
            </tr>
          )}
        </ReportTable>
        <p className="mt-3 text-xs text-slate-500">
          Karyawan unik pada baris Total dihitung ulang lintas kategori (bukan penjumlahan baris di atasnya),
          karena satu karyawan bisa mengikuti beberapa kategori.
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* 2. Per sumber pencatatan ----------------------------------------- */}
        <Card padding="roomy">
          <CardHeader
            title="Realisasi per Sumber Pencatatan"
            description="Asal data tiap halaman pencatatan"
          />
          <ReportTable
            className="mt-5"
            minWidth="min-w-[640px]"
            headers={[
              { label: "Sumber" },
              { label: "Kegiatan", align: "right" },
              { label: "Realisasi Biaya", align: "right" },
              { label: "Keikutsertaan", align: "right" },
              { label: "Karyawan Unik", align: "right" },
              { label: "Jam", align: "right" },
            ]}
            loading={loading && !data}
            failed={Boolean(error)}
          >
            {data?.sources.map((source) => (
              <tr key={source.key} className="border-b border-slate-100 last:border-0">
                <td className="px-4 py-3 font-medium text-slate-800">{source.label}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatNumber(source.activities)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(source.realized)}</td>
                <StatCells stats={source} />
              </tr>
            ))}
          </ReportTable>
        </Card>

        {/* 3. Per level BOD ------------------------------------------------- */}
        <Card padding="roomy">
          <CardHeader
            title="Peserta & Jam per Level BOD"
            description="Level saat mengikuti kegiatan; karyawan yang naik level bisa muncul di dua level"
          />
          <ReportTable
            className="mt-5"
            minWidth="min-w-[560px]"
            headers={[
              { label: "Level" },
              { label: "Keikutsertaan", align: "right" },
              { label: "Karyawan Unik", align: "right" },
              { label: "Jam", align: "right" },
              { label: "Rata-rata Jam / Orang", align: "right" },
            ]}
            loading={loading && !data}
            failed={Boolean(error)}
            emptyMessage="Belum ada peserta pada periode ini."
          >
            {data?.levels.map((level) => (
              <tr key={level.label} className="border-b border-slate-100 last:border-0">
                <td className="px-4 py-3 font-medium text-slate-800">{level.label}</td>
                <StatCells stats={level} />
                <td className="px-4 py-3 text-right tabular-nums">
                  {level.unique_employees > 0
                    ? `${formatNumber(Math.round(level.learning_hours / level.unique_employees))} jam`
                    : "-"}
                </td>
              </tr>
            ))}
          </ReportTable>
        </Card>
      </div>
    </div>
  );
}

/** Baris judul kelompok (PSDM / Non-PSDM) lalu baris kategorinya. */
function KelompokRows({
  label,
  rows,
  startIndex,
}: {
  label: string;
  rows: RkapCategoryRealization[];
  startIndex: number;
}) {
  if (rows.length === 0) return null;

  const subtotal = rows.reduce((jumlah, row) => jumlah + row.realized, 0);

  return (
    <>
      <tr className="border-b border-slate-200 bg-primary-50/70">
        <td colSpan={3} className="px-4 py-2 text-xs font-semibold text-primary-900">
          {label}
        </td>
        <td className="px-4 py-2 text-right text-xs font-semibold tabular-nums text-primary-900">
          {formatRupiah(subtotal)}
        </td>
        <td colSpan={5} />
      </tr>
      {rows.map((row, index) => {
        const kosong = row.activities === 0;
        const sumber = sumberKategori(row);
        // belum bisa dicatat: "-", bukan "Rp 0" yang terbaca "dicatat dan hasilnya nol"
        const angka = (nilai: string) => (sumber ? nilai : "-");

        return (
          <tr key={row.id} className={cn("border-b border-slate-100", kosong && "text-slate-500")}>
            <td className="px-4 py-3 tabular-nums">{startIndex + index + 1}</td>
            <td className="px-4 py-3">
              <p className={cn("font-medium", kosong ? "text-slate-500" : "text-slate-800")}>{row.name}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {sumber ?? "Belum ada form pencatatan"}
                {!row.counts_toward_target && (
                  <Badge tone="slate" className="ml-2">
                    Tidak dihitung ke target
                  </Badge>
                )}
              </p>
            </td>
            <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(row.budget)}</td>
            <td className="px-4 py-3 text-right font-medium tabular-nums">{angka(formatRupiah(row.realized))}</td>
            <td className="px-4 py-3 text-right tabular-nums">{angka(formatRupiah(row.remaining))}</td>
            <td className="px-4 py-3 text-right tabular-nums">{angka(formatNumber(row.activities))}</td>
            <StatCells stats={row} kosong={!sumber} />
          </tr>
        );
      })}
    </>
  );
}

/** Kolom keikutsertaan, karyawan unik, dan jam; urutannya sama di semua tabel. */
function StatCells({ stats, kosong = false }: { stats: RkapParticipantStats; kosong?: boolean }) {
  const angka = (nilai: number) => (kosong ? "-" : formatNumber(nilai));

  return (
    <>
      <td className="px-4 py-3 text-right tabular-nums">{angka(stats.participations)}</td>
      <td className="px-4 py-3 text-right tabular-nums">{angka(stats.unique_employees)}</td>
      <td className="px-4 py-3 text-right tabular-nums">{angka(stats.learning_hours)}</td>
    </>
  );
}

interface ReportHeader {
  label: string;
  align?: "left" | "right";
  className?: string;
}

/** Tabel laporan sederhana dengan judul berwarna tema, digulir horizontal di layar sempit. */
function ReportTable({
  headers,
  children,
  loading,
  failed = false,
  emptyMessage = "Belum ada data.",
  minWidth,
  className,
}: {
  headers: ReportHeader[];
  children: ReactNode;
  loading: boolean;
  /** Data gagal dimuat: jangan tampil "Belum ada data", nanti terbaca realisasinya nol */
  failed?: boolean;
  emptyMessage?: string;
  /** Lebar minimum tabel sebelum digulir, mis. "min-w-[640px]" */
  minWidth: string;
  className?: string;
}) {
  const kosong = !loading && (!children || (Array.isArray(children) && children.flat().every((child) => !child)));

  return (
    <div className={cn("overflow-x-auto rounded-2xl border border-slate-200 bg-white", className)}>
      <table className={cn("w-full text-left text-sm text-slate-700", minWidth)}>
        <thead>
          <tr className={cn("border-b border-primary-950 text-xs font-medium", TABLE_HEAD_CLASS)}>
            {headers.map((header) => (
              <th
                key={header.label}
                className={cn(
                  "whitespace-nowrap px-4 py-3",
                  header.align === "right" && "text-right",
                  header.className,
                )}
              >
                {header.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading || failed || kosong ? (
            <tr>
              <td
                colSpan={headers.length}
                className={cn("px-4 py-10 text-center text-sm", failed ? "text-rose-700" : "text-slate-500")}
              >
                {loading ? "Memuat data..." : failed ? "Data gagal dimuat." : emptyMessage}
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}
