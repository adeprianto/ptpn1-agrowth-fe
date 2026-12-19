"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { FormPageLayout } from "@/components/shared/FormPageLayout";
import { HolidayDatePicker } from "@/components/shared/HolidayDatePicker";
import {
  Alert,
  ButtonLink,
  Card,
  CardHeader,
  Field,
  Input,
  Select,
  Textarea,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAuth } from "@/hooks/useAuth";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useFormValues } from "@/hooks/useFormValues";
import { effectiveDays, pruneHolidays } from "@/lib/holiday-dates";
import { notBefore, requireSelection, requireText } from "@/lib/validation";
import {
  createKegiatan,
  getKegiatan,
  getProgramBudayaList,
  updateKegiatan,
} from "../api/budaya";
import {
  emptyKegiatanForm,
  KATEGORI_OPTIONS,
  toKegiatanFormValues,
  type KategoriKegiatan,
  type KegiatanFormValues,
  breadcrumbProgramBudaya,
  DAFTAR_PROGRAM_PATH,
  PROGRAM_BUDAYA_PATH,
} from "../model/budaya";
import { canManageHeadOffice } from "@/types/auth";

// Nama field di backend berbeda dengan key form, jadi error 422 perlu dipetakan.
const FIELD_MAP = {
  culture_program_id: "programId",
  category: "kategori",
  name: "nama",
  description: "deskripsi",
  start_date: "mulai",
  end_date: "selesai",
  holiday_dates: "tanggalLibur",
} as const;

interface KegiatanBudayaFormProps {
  /** Mode ubah: id kegiatan yang diedit */
  kegiatanId?: string;
  /** Mode tambah: program yang dipilih di halaman hub */
  programId?: string;
}

/**
 * Form tambah/ubah kegiatan budaya: program, kategori, nama, dan jadwalnya.
 * Penyelenggara tidak ditanyakan karena data sumbernya tidak mencatat vendor. Jumlah peserta, jam, dan biaya tidak diisi di sini karena itu
 * dilaporkan per entity di halaman detail kegiatan.
 */
export default function KegiatanBudayaForm({
  kegiatanId,
  programId,
}: KegiatanBudayaFormProps) {
  const router = useRouter();
  const canManageHo = canManageHeadOffice(useAuth().user);
  const isEdit = Boolean(kegiatanId);

  const detail = useAsyncData(
    (signal) => getKegiatan(kegiatanId as string, signal),
    {
      deps: [kegiatanId],
      enabled: isEdit,
    },
  );
  const programs = useAsyncData(getProgramBudayaList);

  const [values, setValues, dirty] = useFormValues(
    detail.data,
    toKegiatanFormValues,
    {
      ...emptyKegiatanForm,
      programId: programId ?? "",
    },
  );

  const hariEfektif = effectiveDays(
    values.tanggalLibur,
    values.mulai,
    values.selesai,
  );
  const idProgramAsal = detail.data?.programId ?? programId;
  const kembaliKe = kegiatanId
    ? `${PROGRAM_BUDAYA_PATH}/${kegiatanId}`
    : idProgramAsal
      ? `${DAFTAR_PROGRAM_PATH}/${idProgramAsal}`
      : DAFTAR_PROGRAM_PATH;

  const { submit, saving, errors, formError } =
    useFormSubmit<KegiatanFormValues>({
      fieldMap: FIELD_MAP,
      successMessage: (form) =>
        `Kegiatan "${form.nama}" berhasil ${isEdit ? "disimpan" : "ditambahkan"}`,
      errorMessage: "Kegiatan gagal disimpan",
      validate: (form) => ({
        programId: requireSelection(form.programId, "Program"),
        kategori: requireSelection(form.kategori, "Kategori Kegiatan"),
        nama: requireText(form.nama, "Nama Kegiatan"),
        mulai: requireText(form.mulai, "Tanggal Mulai"),
        selesai:
          requireText(form.selesai, "Tanggal Selesai") ??
          notBefore(
            form.selesai,
            "Tanggal Selesai",
            form.mulai,
            "Tanggal Mulai",
          ),
      }),
      onSubmit: async (form) => {
        const saved = kegiatanId
          ? await updateKegiatan(kegiatanId, form, hariEfektif)
          : await createKegiatan(form, hariEfektif);
        // lanjut ke detail: di sanalah laporan entity diisi
        router.push(`${PROGRAM_BUDAYA_PATH}/${saved.id}`);
      },
    });

  const setField = useCallback(
    <K extends keyof KegiatanFormValues>(
      key: K,
      value: KegiatanFormValues[K],
    ) => setValues((prev) => ({ ...prev, [key]: value })),
    [setValues],
  );

  /**
   * Ubah tanggal mulai/selesai. Tanggal libur yang tidak lagi berada di
   * antaranya langsung dibuang, supaya tidak ikut terkirim tanpa terlihat.
   */
  const changeDate = (key: "mulai" | "selesai", tanggal: string) =>
    setValues((prev) => {
      const next = { ...prev, [key]: tanggal };
      return {
        ...next,
        tanggalLibur: pruneHolidays(prev.tanggalLibur, [
          next.mulai,
          next.selesai,
        ]),
      };
    });

  // hanya program setahun dengan program terpilih, supaya nama program
  // tahun-tahun lain tidak ikut menumpuk di dropdown
  const programTerpilih = programs.data?.find(
    (program) => program.id === values.programId,
  );
  const programOptions =
    programs.data
      ?.filter(
        (program) =>
          !programTerpilih || program.tahun === programTerpilih.tahun,
      )
      .map((program) => ({
        value: program.id,
        label: `${program.nama} (${program.tahun}), ${program.kelompokLabel}`,
      })) ?? [];
  const namaProgram = programs.data?.find(
    (program) => program.id === idProgramAsal,
  )?.nama;

  if (!canManageHo) {
    return (
      <Alert tone="warning" title="Khusus Head Office">
        Aktivitas program budaya hanya dapat ditambah atau diubah akun Head
        Office.{" "}
        <ButtonLink href={kembaliKe} variant="ghost" size="sm">
          Kembali
        </ButtonLink>
      </Alert>
    );
  }

  return (
    <FormPageLayout
      dirty={dirty}
      variant="plain"
      breadcrumb={[
        ...breadcrumbProgramBudaya(canManageHo),
        ...(namaProgram && idProgramAsal
          ? [
              {
                label: namaProgram,
                href: `${DAFTAR_PROGRAM_PATH}/${idProgramAsal}`,
              },
            ]
          : []),
        { label: isEdit ? "Ubah Kegiatan" : "Tambah Kegiatan" },
      ]}
      title={isEdit ? "Ubah Kegiatan Budaya" : "Tambah Kegiatan Budaya"}
      description="Lengkapi informasi dan jadwal kegiatan. Peserta, jam, dan biaya diisi per entity setelah kegiatan disimpan."
      backHref={kembaliKe}
      loading={detail.loading || programs.loading}
      loadingLabel="Memuat data kegiatan..."
      error={formError ?? detail.error ?? programs.error}
      saving={saving}
      submitLabel={isEdit ? "Simpan Perubahan" : "Simpan Kegiatan"}
      onSubmit={() => submit(values)}
    >
      {/* 1. Informasi Kegiatan ---------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader title="Informasi Kegiatan" />

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field
            label="Program"
            required
            error={errors.programId}
            hint={
              !isEdit && programId
                ? "Terisi dari program yang dipilih"
                : undefined
            }
          >
            <Select
              value={values.programId}
              invalid={Boolean(errors.programId)}
              disabled={saving}
              placeholder="Pilih program..."
              options={programOptions}
              onChange={(event) => setField("programId", event.target.value)}
            />
          </Field>

          <Field label="Kategori Kegiatan" required error={errors.kategori}>
            <Select
              value={values.kategori}
              invalid={Boolean(errors.kategori)}
              disabled={saving}
              placeholder="Pilih kategori..."
              options={KATEGORI_OPTIONS}
              onChange={(event) =>
                setField(
                  "kategori",
                  event.target.value as KategoriKegiatan | "",
                )
              }
            />
          </Field>

          <Field
            label="Nama Kegiatan"
            required
            error={errors.nama}
            className="sm:col-span-2"
          >
            <Input
              value={values.nama}
              invalid={Boolean(errors.nama)}
              disabled={saving}
              placeholder="Cth. Culture Booster Batch 3"
              onChange={(event) => setField("nama", event.target.value)}
            />
          </Field>

          <Field
            label="Deskripsi"
            error={errors.deskripsi}
            className="sm:col-span-2"
          >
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

      {/* 2. Jadwal ------------------------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader
          title="Jadwal Kegiatan"
          description="Tandai tanggal libur di antara mulai dan selesai - Sabtu/Minggu tidak otomatis dihitung libur."
        />

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Tanggal Mulai" required error={errors.mulai}>
            <Input
              type="date"
              value={values.mulai}
              invalid={Boolean(errors.mulai)}
              disabled={saving}
              onChange={(event) => changeDate("mulai", event.target.value)}
            />
          </Field>

          <Field label="Tanggal Selesai" required error={errors.selesai}>
            <Input
              type="date"
              value={values.selesai}
              min={values.mulai || undefined}
              invalid={Boolean(errors.selesai)}
              disabled={saving}
              onChange={(event) => changeDate("selesai", event.target.value)}
            />
          </Field>

          <Field
            label="Tanggal Libur"
            error={errors.tanggalLibur}
            className="sm:col-span-2"
          >
            <HolidayDatePicker
              startDate={values.mulai}
              endDate={values.selesai}
              value={values.tanggalLibur}
              onChange={(tanggalLibur) =>
                setField("tanggalLibur", tanggalLibur)
              }
              disabled={saving}
            />
          </Field>
        </div>
      </Card>
    </FormPageLayout>
  );
}
