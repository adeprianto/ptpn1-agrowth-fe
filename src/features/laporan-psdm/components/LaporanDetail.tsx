"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert, Badge, ButtonLink, Card, CardHeader, Field, StaticValue } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatDate, formatNumber, formatRupiah } from "@/lib/format";
import { countDays, formatDateLabel } from "@/lib/holiday-dates";
import { getTraining } from "@/features/program-pelatihan/api/pelatihan";
import { PESERTA_BELUM_TERDAFTAR_HREF } from "@/features/peserta-belum-terdaftar/model/peserta";
import { PesertaBiayaTable } from "./PesertaBiayaTable";
import { PesertaEntitasSaya } from "./PesertaEntitasSaya";
import { getTrainingRealizationDetail } from "../api/laporan";
import {
  countEffectiveDays,
  JENIS_BIAYA_PELATIHAN_LABEL,
  methodLabel,
  needsLocation,
  PESAN_PELATIHAN_NONAKTIF,
  toNumber,
} from "../model/laporan";
import { sectionBreadcrumb, type LaporanSection } from "../model/section";

/** Satu isian hanya-baca: label di atas, nilai di bawah. */
function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Field label={label}>
      <StaticValue>{children}</StaticValue>
    </Field>
  );
}

/** Jam & biaya dibaca dari baris peserta; akun tanpa karyawan di laporan ini tidak menerima barisnya. */
const jamPerHari = (jam: string) => (jam === "" ? "-" : `${jam} jam/hari`);

/**
 * Detail satu laporan realisasi, hanya untuk dilihat, jadi tetap bisa dibuka
 * walaupun pelatihannya non-aktif. Susunannya sama dengan form laporan.
 *
 * Alurnya: muat laporan -> dari situ dapat id pelatihan -> muat pelatihannya.
 */
interface LaporanDetailProps {
  laporanId: string;
  /** Halaman konsolidasi atau satu kategori PSDM */
  section: LaporanSection;
}

export function LaporanDetail({ laporanId, section }: LaporanDetailProps) {
  const query = useAsyncData((signal) => getTrainingRealizationDetail(laporanId, signal), {
    deps: [laporanId],
  });
  // Saat dimuat ulang setelah "Simpan Peserta", data lama (laporan yang sama) tetap
  // tampil supaya halaman tidak kosong sejenak dan posisi gulir tidak hilang.
  const [terakhir, setTerakhir] = useState({ id: laporanId, data: query.data });
  if (query.data && query.data !== terakhir.data) setTerakhir({ id: laporanId, data: query.data });
  const laporan = {
    ...query,
    data: query.data ?? (query.loading && terakhir.id === laporanId ? terakhir.data : null),
  };

  const trainingId = laporan.data?.trainingId;
  const pelatihan = useAsyncData((signal) => getTraining(trainingId as string, signal), {
    deps: [trainingId],
    enabled: Boolean(trainingId),
  });

  const form = laporan.data?.form;
  const data = pelatihan.data;
  const listHref = trainingId
    ? `${section.basePath}/pelatihan/${trainingId}`
    : section.basePath;
  // data program dimuat setelah laporan; selama itu isiannya tidak boleh tampil kosong
  const nilaiProgram = (value: string | null | undefined) =>
    data ? (value ?? "-") : pelatihan.error ? "Tidak dapat dimuat" : "Memuat...";

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          ...sectionBreadcrumb(section),
          { label: data?.nama ?? "Pelatihan", href: listHref },
          { label: "Detail Laporan" },
        ]}
      />

      <PageHeader
        title={`Detail ${section.reportTitle}`}
        description={data?.nama}
        action={
          // tombol ubah hanya untuk pelatihan yang masih aktif, dan laporan milik entity akun
          data?.aktif && laporan.data?.bisaDiubah && (
            <ButtonLink href={`${section.basePath}/${laporanId}/edit`} size="lg" icon={Pencil}>
              Ubah Laporan
            </ButtonLink>
          )
        }
      />

      {laporan.error && <Alert tone="error">Gagal memuat laporan: {laporan.error}</Alert>}
      {pelatihan.error && <Alert tone="error">Gagal memuat pelatihan: {pelatihan.error}</Alert>}
      {data && !data.aktif && <Alert tone="warning">{PESAN_PELATIHAN_NONAKTIF}</Alert>}
      {laporan.data && !laporan.data.bisaDiubah && (
        <Alert tone="info">
          Laporan ini milik {laporan.data.entityPelaporNama ?? "entity lain"}. Yang ditampilkan hanya karyawan Anda
          beserta jam dan biayanya.{" "}
          {laporan.data.bisaAturKaryawan
            ? "Anda bisa menambah atau mengeluarkan karyawan Anda dan mengisi biaya perjalanan dinasnya; data laporan lainnya hanya bisa diubah pemiliknya."
            : "Anda hanya diberi akses lihat."}
        </Alert>
      )}
      {laporan.data?.biayaPerluDicek && (
        <Alert tone="warning" title="Biaya perlu dicek">
          Biaya pelatihan di file upload hanya terisi untuk sebagian peserta, sehingga dipakai nilai terkecil
          untuk semua peserta. Periksa biayanya; tanda ini hilang setelah laporan disimpan lewat form atau
          diunggah ulang dengan biaya lengkap.
        </Alert>
      )}
      {form?.peserta.some((peserta) => peserta.belumTerdaftar) && (
        <Alert tone="info" title="Ada peserta yang belum terdaftar di data karyawan">
          Lengkapi no SAP mereka di halaman{" "}
          <Link href={PESERTA_BELUM_TERDAFTAR_HREF} className="font-medium underline">
            Peserta Belum Terdaftar
          </Link>
          ; begitu cocok dengan data karyawan, peserta otomatis dipindahkan ke karyawan itu.
        </Alert>
      )}

      {!form ? (
        !laporan.error && (
          <Card padding="roomy" className="text-center text-sm text-slate-500">
            Memuat data laporan...
          </Card>
        )
      ) : (
        <>
          {/* 1. Rincian Pelatihan */}
          <Card padding="roomy">
            <CardHeader
              title="Rincian Pelatihan"
            />
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Info label="Nama Pelatihan">{nilaiProgram(data?.nama)}</Info>
              <Info label="Penyelenggara / PIC">{nilaiProgram(data?.penyelenggara)}</Info>
              {/* selalu ikut programnya */}
              <Info label="Jenis Pengembangan">{nilaiProgram(data?.jenisPsdmLabel)}</Info>
              <Info label="Jenis Kompetensi">{nilaiProgram(data?.jenisKompetensiLabel)}</Info>
              <Info label="Bidang">{nilaiProgram(data?.bidangLabel)}</Info>
            </div>
          </Card>

          {/* 2. Waktu & Lokasi */}
          <Card padding="roomy">
            <CardHeader title="Waktu & Lokasi Pelatihan" />
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Info label="Tanggal Mulai">{formatDate(form.tanggalMulai)}</Info>
              <Info label="Tanggal Akhir">{formatDate(form.tanggalAkhir)}</Info>
              <Info label="Durasi">
                {countDays(form.tanggalMulai, form.tanggalAkhir)} hari kalender −{" "}
                {form.tanggalLibur.length} libur = {countEffectiveDays(form)} hari efektif
              </Info>
              <Info label="Tanggal Libur">
                {form.tanggalLibur.length > 0
                  ? form.tanggalLibur.map(formatDateLabel).join(", ")
                  : "Tidak ada"}
              </Info>
              <Info label="Metode Pelatihan">{methodLabel(form.metode)}</Info>
              {needsLocation(form.metode) && (
                <>
                  <Info label="Kota Pelatihan">{form.kota}</Info>
                  <div className="sm:col-span-2">
                    <Info label="Lokasi Pelatihan (Alamat)">{form.alamat}</Info>
                  </div>
                </>
              )}
            </div>
          </Card>

          {/* 3. Durasi */}
          <Card padding="roomy">
            <CardHeader title="Durasi Pelatihan" description="Jam pembelajaran per hari untuk setiap peserta" />
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
              <Info label="Experiential Learning">{jamPerHari(form.jamExperiential)}</Info>
              <Info label="Social Learning">{jamPerHari(form.jamSocial)}</Info>
              <Info label="Formal Learning">{jamPerHari(form.jamFormal)}</Info>
            </div>
          </Card>

          {/* 4. Biaya */}
          <Card padding="roomy">
            <CardHeader title="Biaya Pelatihan" />
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
              <Info label="Entity Pelapor">{laporan.data?.entityPelaporNama ?? "-"}</Info>
              <Info label="Kategori Pembiayaan">{laporan.data?.kategoriBiayaNama ?? "-"}</Info>
              <Info label="Alokasi Biaya">{laporan.data?.alokasiBiayaNama ?? "-"}</Info>
              <Info
                label={
                  form.jenisBiaya === "per_person"
                    ? "Biaya Pelatihan per Peserta"
                    : "Biaya Pelatihan per Kegiatan"
                }
              >
                {form.peserta.length === 0
                  ? "-"
                  : `${formatRupiah(toNumber(form.biayaPelatihan))} (${JENIS_BIAYA_PELATIHAN_LABEL[form.jenisBiaya]})`}
              </Info>
            </div>
          </Card>

          {/* 5. Peserta & biaya riil: entity peserta bisa mengatur karyawannya sendiri */}
          {laporan.data && !laporan.data.bisaDiubah && laporan.data.bisaAturKaryawan && data?.aktif ? (
            <PesertaEntitasSaya
              // dimuat ulang setelah simpan; versi baru mengisi ulang isian
              key={laporan.data.versi}
              laporanId={laporanId}
              pesertaAwal={form.peserta}
              jenisBiaya={form.jenisBiaya}
              biayaPelatihan={toNumber(form.biayaPelatihan)}
              onSaved={laporan.refresh}
            />
          ) : (
            <Card padding="roomy">
              <CardHeader
                title="Informasi Peserta & Alokasi Biaya Riil"
                action={<Badge tone="emerald">{formatNumber(form.peserta.length)} Peserta</Badge>}
              />
              <div className="mt-5">
                <PesertaBiayaTable
                  peserta={form.peserta}
                  jenisBiaya={form.jenisBiaya}
                  biayaPelatihan={toNumber(form.biayaPelatihan)}
                  readOnly
                />
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
