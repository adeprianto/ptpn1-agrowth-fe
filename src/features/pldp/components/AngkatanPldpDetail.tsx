"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { PESERTA_BELUM_TERDAFTAR_HREF } from "@/features/peserta-belum-terdaftar/model/peserta";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert, Badge, ButtonLink, Card, CardHeader, Field, StaticValue } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { formatDate, formatNumber, formatRupiah, todayIso } from "@/lib/format";
import { countDays, countHolidaysWithin, formatDateLabel } from "@/lib/holiday-dates";
import { PesertaPldpEntitasSaya } from "./PesertaPldpEntitasSaya";
import { PesertaPldpTable } from "./PesertaPldpTable";
import { getAngkatan } from "../api/pldp";
import {
  JENIS_PEMBELAJARAN,
  programTone,
  punyaBiaya,
  STATUS_TAHAP,
  statusOf,
  type TahapPldp,
} from "../model/pldp";

/** Satu isian hanya-baca: label di atas, nilai di bawah. */
function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Field label={label}>
      <StaticValue>{children}</StaticValue>
    </Field>
  );
}

/** Satu tahap PLDP: nama, rentang tanggal, lama, libur, dan statusnya hari ini. */
function TahapCard({
  tahap,
  urutan,
  today,
  tanggalLibur,
}: {
  tahap: TahapPldp;
  urutan: number;
  today: string;
  /** Seluruh libur angkatan; yang ditampilkan hanya yang jatuh di tahap ini */
  tanggalLibur: string[];
}) {
  const status = STATUS_TAHAP[statusOf(tahap.mulai, tahap.selesai, today)];
  const hari = countDays(tahap.mulai, tahap.selesai);
  const libur =
    tahap.mulai && tahap.selesai
      ? tanggalLibur.filter((date) => countHolidaysWithin([date], tahap.mulai!, tahap.selesai!) > 0)
      : [];

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-semibold text-primary-800">
            {urutan}
          </span>
          <p className="font-semibold text-slate-800">{tahap.label}</p>
        </div>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>
      <p className="mt-3 text-sm text-slate-700">
        {tahap.mulai ? `${formatDate(tahap.mulai)} – ${formatDate(tahap.selesai)}` : "-"}
      </p>
      {hari > 0 && (
        <p className="mt-1 text-xs text-slate-500">
          {libur.length > 0
            ? `${formatNumber(tahap.hariEfektif)} hari efektif dari ${formatNumber(hari)} hari`
            : `${formatNumber(hari)} hari`}
        </p>
      )}
      {libur.length > 0 && (
        <p className="mt-1 text-xs text-rose-600">Libur: {libur.map(formatDateLabel).join(", ")}</p>
      )}

      {/* Durasi pembelajaran tahap ini */}
      <dl className="mt-3 space-y-1 border-t border-slate-200 pt-3 text-xs">
        {tahap.durasi.map((item) => (
          <div key={item.jenis} className="flex justify-between gap-2">
            <dt className="text-slate-500">{JENIS_PEMBELAJARAN[item.jenis].label}</dt>
            <dd className="font-medium text-slate-700">
              {item.jamPerHari === null ? "-" : `${formatNumber(item.jamPerHari)} jam/hari`}
            </dd>
          </div>
        ))}
        <div className="flex justify-between gap-2 pt-1">
          <dt className="font-semibold text-slate-600">Total per peserta</dt>
          <dd className="font-semibold text-slate-800">
            {tahap.totalJam === null ? "-" : `${formatNumber(tahap.totalJam)} jam`}
          </dd>
        </div>
      </dl>
    </div>
  );
}

/** Detail satu angkatan PLDP: informasi umum, jadwal tiga tahap, dan peserta. */
export function AngkatanPldpDetail({ angkatanId }: { angkatanId: string }) {
  const angkatan = useAsyncData((signal) => getAngkatan(angkatanId, signal), {
    deps: [angkatanId],
  });
  const { error, refresh } = angkatan;
  // Saat dimuat ulang setelah simpan, data lama tetap tampil supaya halaman
  // tidak kosong sejenak dan posisi gulir tidak hilang.
  const [terakhir, setTerakhir] = useState(angkatan.data);
  if (angkatan.data && angkatan.data !== terakhir) setTerakhir(angkatan.data);
  const data = angkatan.data ?? (angkatan.loading ? terakhir : null);

  const today = todayIso();
  const judul = data ? `${data.programKode} · ${data.label}${data.bidang ? ` ${data.bidangLabel}` : ""}` : "Detail Angkatan";
  const tidakTerdaftar = data?.peserta.filter((peserta) => peserta.pegawaiId === null).length ?? 0;

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "PLDP", href: "/dashboard/pldp" },
          { label: data ? `${data.programKode} ${data.label}` : "Detail Angkatan" },
        ]}
      />

      <PageHeader
        title={judul}
        description={data?.programNama}
        action={
          data?.bisaDiubah && (
            <ButtonLink href={`/dashboard/pldp/${angkatanId}/edit`} size="lg" icon={Pencil}>
              Ubah Angkatan
            </ButtonLink>
          )
        }
      />

      {error && <Alert tone="error">Gagal memuat angkatan: {error}</Alert>}
      {data && !data.bisaDiubah && (
        <Alert tone="info">
          Angkatan ini milik {data.entityPelapor ?? "entity lain"}. Yang ditampilkan hanya karyawan Anda.{" "}
          {data.bisaAturKaryawan
            ? "Anda bisa menambah atau mengeluarkan karyawan Anda; data angkatan lainnya hanya bisa diubah pemiliknya."
            : "Anda hanya diberi akses lihat."}
        </Alert>
      )}

      {!data ? (
        !error && (
          <Card padding="roomy" className="text-center text-sm text-slate-500">
            Memuat data angkatan...
          </Card>
        )
      ) : (
        <>
          {/* 1. Informasi angkatan */}
          <Card padding="roomy">
            <CardHeader
              title="Informasi Angkatan"
              action={<Badge tone={programTone(data.programId)}>{data.programKode}</Badge>}
            />
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Info label="Program">{data.programNama}</Info>
              <Info label="Angkatan">{data.label}</Info>
              <Info label="Bidang">{data.bidangLabel}</Info>
              <Info label="Lokasi">{data.lokasi ?? "-"}</Info>
              <Info label="Penyelenggara">{data.penyelenggara ?? "-"}</Info>
              <Info label="Entity Pelapor">{data.entityPelapor ?? "-"}</Info>
              <Info label="Periode Program">
                {data.mulai ? `${formatDate(data.mulai)} – ${formatDate(data.selesai)}` : "-"}
              </Info>
            </div>
          </Card>

          {/* 2. Jadwal tiga tahap */}
          <Card padding="roomy">
            <CardHeader
              title="Jadwal Program"
              description="PLDP berjalan dalam tiga tahap berurutan"
              action={
                <Badge tone="emerald">
                  Total {formatNumber(data.totalJam)} jam per peserta
                </Badge>
              }
            />
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              {data.tahap.map((tahap, index) => (
                <TahapCard
                  key={tahap.label}
                  tahap={tahap}
                  urutan={index + 1}
                  today={today}
                  tanggalLibur={data.tanggalLibur}
                />
              ))}
            </div>
          </Card>

          {/* 3. Biaya */}
          <Card padding="roomy">
            <CardHeader
              title="Biaya Program"
              description="Biaya layanan (bila ada) dihitung sekali per angkatan"
            />
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
              <Info label="Biaya per Peserta">
                {data.nominalBiaya === null ? "-" : formatRupiah(data.nominalBiaya)}
              </Info>
              <Info label="Biaya Layanan">
                {data.biayaLayanan === null ? "Tidak ada" : formatRupiah(data.biayaLayanan)}
              </Info>
              <Info label={`Total Biaya (${formatNumber(data.jumlahPeserta)} peserta)`}>
                {punyaBiaya(data) ? formatRupiah(data.totalBiaya) : "-"}
              </Info>
            </div>
          </Card>

          {/* 4. Peserta: entity dengan akses edit mengatur karyawannya sendiri */}
          {!data.bisaDiubah && data.bisaAturKaryawan ? (
            <PesertaPldpEntitasSaya
              // dimuat ulang setelah simpan; daftar baru mengisi ulang pilihan
              key={data.peserta.map((peserta) => peserta.nik).join(",")}
              angkatanId={angkatanId}
              pesertaAwal={data.peserta}
              onSaved={refresh}
            />
          ) : (
            <Card padding="roomy">
              <CardHeader
                title="Peserta"
                action={<Badge tone="emerald">{formatNumber(data.peserta.length)} Peserta</Badge>}
                description="Jabatan dan penempatan yang tampil adalah posisi peserta saat ini"
              />
              {tidakTerdaftar > 0 && (
                <Alert tone="info" className="mt-4">
                  {formatNumber(tidakTerdaftar)} peserta belum ada di data karyawan; data yang tampil
                  adalah isian peserta belum terdaftar. Lengkapi di halaman{" "}
                  <Link href={PESERTA_BELUM_TERDAFTAR_HREF} className="font-medium underline">
                    Peserta Belum Terdaftar
                  </Link>
                  .
                </Alert>
              )}
              <div className="mt-5">
                <PesertaPldpTable peserta={data.peserta} />
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
