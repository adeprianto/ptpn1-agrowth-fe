"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { FormPageLayout } from "@/components/shared/FormPageLayout";
import { Card, CardHeader, Field, Input, SearchableSelect, StaticValue, Textarea } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useFormValues } from "@/hooks/useFormValues";
import { formatNumber, formatRupiah } from "@/lib/format";
import { ApiError } from "@/lib/http-client";
import { notBefore, requireSelection, requireText } from "@/lib/validation";
import { searchVendorOptions } from "@/features/penyelenggara-pelatihan/api/vendor";
import { KhususHeadOffice } from "./KhususHeadOffice";
import { errorPerBaris, PesertaBiayaSection } from "./PesertaBiayaSection";
import { createKegiatan, getKegiatan, updateKegiatan } from "../api/assessment";
import {
  ASSESSMENT_PATH,
  biayaEfektif,
  emptyKegiatanForm,
  toKegiatanFormValues,
  type BarisPeserta,
  type BiayaAssessment,
  type KegiatanFormValues,
} from "../model/assessment";

// Nama field di backend berbeda dengan key form, jadi error 422 perlu dipetakan.
const FIELD_MAP = {
  name: "nama",
  vendor_id: "vendorId",
  description: "deskripsi",
  start_date: "mulai",
  end_date: "selesai",
} as const;

/**
 * Form kegiatan assessment.
 *
 * Tambah: satu halaman seperti form Laporan PSDM — informasi kegiatan, biaya,
 * pilih peserta (tabel karyawan / unggah Excel / tambah manual), dan daftar
 * peserta beserta biayanya; semuanya disimpan dalam satu request.
 * Ubah: informasi kegiatan saja; peserta & biaya diubah di Kelola Peserta.
 */
export function AssessmentForm({ kegiatanId }: { kegiatanId?: string }) {
  return (
    <KhususHeadOffice>
      <AssessmentFormContent kegiatanId={kegiatanId} />
    </KhususHeadOffice>
  );
}

function AssessmentFormContent({ kegiatanId }: { kegiatanId?: string }) {
  const router = useRouter();
  const isEdit = Boolean(kegiatanId);

  const detail = useAsyncData((signal) => getKegiatan(kegiatanId as string, signal), {
    deps: [kegiatanId],
    enabled: isEdit,
  });

  const [values, setValues, dirty] = useFormValues(detail.data, toKegiatanFormValues, emptyKegiatanForm);
  // peserta hanya diisi di mode tambah
  const [peserta, setPeserta] = useState<BarisPeserta[]>([]);
  const [rowErrors, setRowErrors] = useState<Record<string, string[]>>({});
  const kembaliKe = kegiatanId ? `${ASSESSMENT_PATH}/${kegiatanId}` : ASSESSMENT_PATH;
  const biaya: BiayaAssessment = { jenis: values.jenisBiaya, nominal: values.biayaNominal };

  const { submit, saving, errors, formError } = useFormSubmit<KegiatanFormValues>({
    fieldMap: FIELD_MAP,
    successMessage: (form) =>
      isEdit
        ? `Kegiatan "${form.nama.trim()}" berhasil disimpan`
        : `Kegiatan "${form.nama.trim()}" berhasil ditambahkan dengan ${formatNumber(peserta.length)} peserta`,
    errorMessage: "Kegiatan gagal disimpan",
    validate: (form) => ({
      nama: requireText(form.nama, "Nama Kegiatan"),
      vendorId: requireSelection(form.vendorId, "Vendor"),
      mulai: requireText(form.mulai, "Tanggal Mulai"),
      selesai:
        requireText(form.selesai, "Tanggal Selesai") ??
        notBefore(form.selesai, "Tanggal Selesai", form.mulai, "Tanggal Mulai"),
      biayaNominal: isEdit ? undefined : cekBiaya(form),
    }),
    onSubmit: async (form) => {
      setRowErrors({});

      if (kegiatanId) {
        await updateKegiatan(kegiatanId, form);
        router.push(`${ASSESSMENT_PATH}/${kegiatanId}`);
        return;
      }

      try {
        const saved = await createKegiatan(form, peserta);
        router.push(`${ASSESSMENT_PATH}/${saved.id}`);
      } catch (caught) {
        if (caught instanceof ApiError && caught.errors) setRowErrors(errorPerBaris(caught.errors, peserta));
        throw caught;
      }
    },
  });

  const setField = useCallback(
    <K extends keyof KegiatanFormValues>(key: K, value: KegiatanFormValues[K]) =>
      setValues((prev) => ({ ...prev, [key]: value })),
    [setValues],
  );

  const total = isEdit ? 0 : biayaEfektif(peserta, biaya).reduce((sum, value) => sum + value, 0);

  return (
    <FormPageLayout
      dirty={dirty || peserta.length > 0}
      variant="plain"
      breadcrumb={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Assessment", href: ASSESSMENT_PATH },
        ...(detail.data ? [{ label: detail.data.nama, href: kembaliKe }] : []),
        { label: isEdit ? "Ubah Kegiatan" : "Tambah Kegiatan" },
      ]}
      title={isEdit ? "Ubah Kegiatan Assessment" : "Tambah Laporan Assessment"}
      description={
        isEdit
          ? "Ubah informasi dan jadwal kegiatan. Peserta dan biaya diubah di halaman Kelola Peserta."
          : "Lengkapi informasi kegiatan, biaya, dan peserta assessment."
      }
      backHref={kembaliKe}
      loading={detail.loading}
      loadingLabel="Memuat data kegiatan..."
      error={formError ?? detail.error}
      saving={saving}
      submitLabel={
        isEdit ? "Simpan Perubahan" : `Simpan ${formatNumber(peserta.length)} Peserta · ${formatRupiah(total)}`
      }
      submitDisabledReason={
        !isEdit && peserta.length === 0 ? "Pilih minimal satu peserta assessment untuk menyimpan." : null
      }
      onSubmit={() => submit(values)}
    >
      {/* 1. Informasi Kegiatan ---------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader title="Informasi Kegiatan" />

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field
            label="Nama Kegiatan"
            required
            error={errors.nama}
            hint="Nama tiap kegiatan harus berbeda."
            className="sm:col-span-2"
          >
            <Input
              value={values.nama}
              invalid={Boolean(errors.nama)}
              disabled={saving}
              maxLength={200}
              placeholder="Cth. Assessment Calon Kepala Bagian 2026"
              onChange={(event) => setField("nama", event.target.value)}
            />
          </Field>

          <Field label="Vendor" required error={errors.vendorId} hint="Satu kegiatan memakai satu vendor.">
            <SearchableSelect
              value={values.vendorId}
              selectedLabel={values.vendorNama || null}
              invalid={Boolean(errors.vendorId)}
              disabled={saving}
              placeholder="Pilih vendor..."
              searchPlaceholder="Cari nama, kota, atau email vendor..."
              emptyMessage="Vendor tidak ditemukan"
              loadOptions={searchVendorOptions}
              onChange={(value, option) =>
                setValues((prev) => ({ ...prev, vendorId: value, vendorNama: option?.label ?? "" }))
              }
            />
          </Field>

          <Field label="Pembebanan Biaya" hint="Untuk saat ini seluruh biaya assessment dibebankan ke Head Office.">
            <StaticValue>Head Office</StaticValue>
          </Field>

          <Field label="Tanggal Mulai" required error={errors.mulai}>
            <Input
              type="date"
              value={values.mulai}
              invalid={Boolean(errors.mulai)}
              disabled={saving}
              onChange={(event) => setField("mulai", event.target.value)}
            />
          </Field>

          <Field label="Tanggal Selesai" required error={errors.selesai}>
            <Input
              type="date"
              value={values.selesai}
              min={values.mulai || undefined}
              invalid={Boolean(errors.selesai)}
              disabled={saving}
              onChange={(event) => setField("selesai", event.target.value)}
            />
          </Field>

          <Field label="Deskripsi" error={errors.deskripsi} className="sm:col-span-2">
            <Textarea
              rows={3}
              value={values.deskripsi}
              invalid={Boolean(errors.deskripsi)}
              disabled={saving}
              placeholder="Catatan singkat tentang kegiatan (opsional)"
              onChange={(event) => setField("deskripsi", event.target.value)}
            />
          </Field>
        </div>
      </Card>

      {!isEdit && (
        <PesertaBiayaSection
          baris={peserta}
          setBaris={setPeserta}
          biaya={biaya}
          onBiayaChange={(next) => setValues((prev) => ({ ...prev, jenisBiaya: next.jenis, biayaNominal: next.nominal }))}
          biayaError={errors.biayaNominal}
          rowErrors={rowErrors}
          disabled={saving}
        />
      )}
    </FormPageLayout>
  );
}

/** Biaya hanya diisi di bagian Biaya Assessment, jadi nominalnya wajib. */
function cekBiaya(form: KegiatanFormValues): string | undefined {
  if (form.biayaNominal !== "") return undefined;
  return form.jenisBiaya === "per_peserta"
    ? "Biaya Assessment per Peserta wajib diisi."
    : "Biaya Assessment per Kegiatan wajib diisi.";
}
