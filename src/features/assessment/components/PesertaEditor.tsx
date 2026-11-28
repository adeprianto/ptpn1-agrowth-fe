"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FormPageLayout } from "@/components/shared/FormPageLayout";
import { useToast } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useFormValues } from "@/hooks/useFormValues";
import { formatDate, formatNumber, formatRupiah } from "@/lib/format";
import { ApiError } from "@/lib/http-client";
import { KhususHeadOffice } from "./KhususHeadOffice";
import { errorPerBaris, PesertaBiayaSection } from "./PesertaBiayaSection";
import { getKegiatan, syncPeserta } from "../api/assessment";
import {
  ASSESSMENT_PATH,
  barisDariPeserta,
  biayaAwal,
  BIAYA_KOSONG,
  biayaEfektif,
  type BarisPeserta,
  type BiayaAssessment,
  type KegiatanAssessmentDetail,
} from "../model/assessment";

const tanpaPeserta: BarisPeserta[] = [];
const toBaris = (data: KegiatanAssessmentDetail) => data.peserta.map(barisDariPeserta);

/**
 * Kelola peserta satu kegiatan assessment dan biaya assessment per orangnya,
 * dengan bagian yang sama seperti form tambah kegiatan.
 *
 * Seluruh daftar disimpan sekaligus (PUT /participants mengganti daftar
 * lama). Biaya diisi di bagian Biaya Assessment; kalau biaya tersimpan
 * berbeda-beda per orang, nominalnya kosong dan biaya tersimpan tetap dipakai
 * sampai diisi (lihat `biayaAwal`).
 */
export function PesertaEditor({ kegiatanId }: { kegiatanId: string }) {
  return (
    <KhususHeadOffice>
      <PesertaEditorContent kegiatanId={kegiatanId} />
    </KhususHeadOffice>
  );
}

function PesertaEditorContent({ kegiatanId }: { kegiatanId: string }) {
  const router = useRouter();
  const toast = useToast();
  const query = useAsyncData((signal) => getKegiatan(kegiatanId, signal), { deps: [kegiatanId] });
  const data = query.data;

  const [baris, setBaris, dirty] = useFormValues(data, toBaris, tanpaPeserta);
  const [biaya, setBiaya, biayaBerubah] = useFormValues<KegiatanAssessmentDetail, BiayaAssessment>(
    data,
    biayaAwal,
    BIAYA_KOSONG,
  );
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<Record<string, string[]>>({});

  const detailHref = `${ASSESSMENT_PATH}/${kegiatanId}`;
  const total = biayaEfektif(baris, biaya).reduce((sum, value) => sum + value, 0);
  const biayaKosong = biaya.jenis === "per_kegiatan" && biaya.nominal === "" && baris.length > 0;

  async function handleSubmit() {
    setFormError(null);
    setRowErrors({});
    setSaving(true);

    try {
      await syncPeserta(kegiatanId, baris, biaya);
      toast.success(`Peserta "${data?.nama}" berhasil disimpan`, `${formatNumber(baris.length)} peserta · ${formatRupiah(total)}`);
      router.push(detailHref);
    } catch (caught) {
      setSaving(false);
      if (caught instanceof ApiError && caught.status === 422 && caught.errors) {
        setRowErrors(errorPerBaris(caught.errors, baris));
      }
      setFormError((caught as Error).message);
      toast.error("Peserta gagal disimpan", (caught as Error).message);
    }
  }

  return (
    <FormPageLayout
      dirty={dirty || biayaBerubah}
      variant="plain"
      breadcrumb={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Assessment", href: ASSESSMENT_PATH },
        ...(data ? [{ label: data.nama, href: detailHref }] : []),
        { label: "Kelola Peserta & Biaya" },
      ]}
      title="Kelola Peserta & Biaya"
      description={
        data
          ? [data.nama, data.vendor, `${formatDate(data.mulai)} – ${formatDate(data.selesai)}`].filter(Boolean).join(" · ")
          : undefined
      }
      backHref={detailHref}
      loading={!data && !query.error}
      loadingLabel="Memuat peserta..."
      error={formError ?? query.error}
      saving={saving}
      submitLabel={`Simpan ${formatNumber(baris.length)} Peserta · ${formatRupiah(total)}`}
      submitDisabledReason={biayaKosong ? "Isi Biaya Assessment per Kegiatan untuk dibagi rata ke peserta." : null}
      onSubmit={handleSubmit}
    >
      {data && (
        <PesertaBiayaSection
          baris={baris}
          setBaris={setBaris}
          biaya={biaya}
          onBiayaChange={setBiaya}
          biayaWajib={false}
          rowErrors={rowErrors}
          disabled={saving}
        />
      )}
    </FormPageLayout>
  );
}
