"use client";

import { useRouter } from "next/navigation";
import { FormPageLayout } from "@/components/shared/FormPageLayout";
import { Badge, Card, CardHeader, Field, Input, Select, TagInput, Textarea } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useFormValues } from "@/hooks/useFormValues";
import { requireSelection, requireText } from "@/lib/validation";
import { createKompetensi, getKompetensi, getRumpunList, updateKompetensi } from "../api/kompetensi";
import {
  emptyKompetensiForm,
  LEVEL_KOMPETENSI,
  LEVEL_TONE,
  toKompetensiFormValues,
  type KompetensiFormValues,
} from "../model/kompetensi";

// Nama field di backend berbeda dengan key form, jadi error 422 perlu dipetakan.
const FIELD_MAP = {
  competency_group_id: "rumpunId",
  code: "kode",
  name: "nama",
  name_en: "namaEn",
  definition: "definisi",
  skills: "skill",
  knowledge: "knowledge",
  specializations: "spesialisasi",
  level_descriptions: "uraianLevel",
} as const;

const BUTIR_HINT = "Ketik satu butir lalu tekan Enter. Bisa juga menempel beberapa baris sekaligus dari Excel.";

interface KompetensiFormProps {
  /** Mode ubah: id kompetensi yang diedit */
  kompetensiId?: string;
}

/**
 * Form tambah/ubah kompetensi:
 * 1. Informasi Kompetensi — rumpun, kode, nama, definisi
 * 2. Skill & Knowledge    — daftar butir (+ spesialisasi opsional)
 * 3. Level Kompetensi     — uraian perilaku level 1–6
 */
export function KompetensiForm({ kompetensiId }: KompetensiFormProps) {
  const router = useRouter();
  const isEdit = Boolean(kompetensiId);

  const detail = useAsyncData((signal) => getKompetensi(kompetensiId as string, signal), {
    deps: [kompetensiId],
    enabled: isEdit,
  });
  const rumpun = useAsyncData(getRumpunList);

  const [values, setValues] = useFormValues(detail.data, toKompetensiFormValues, emptyKompetensiForm);

  const { submit, saving, errors, formError } = useFormSubmit<KompetensiFormValues>({
    fieldMap: FIELD_MAP,
    successMessage: (form) =>
      isEdit ? `Perubahan kompetensi "${form.nama}" berhasil disimpan` : `Kompetensi "${form.nama}" berhasil ditambahkan`,
    errorMessage: isEdit ? "Perubahan kompetensi gagal disimpan" : "Kompetensi gagal ditambahkan",
    validate: (form) => ({
      rumpunId: requireSelection(form.rumpunId, "Rumpun"),
      kode: requireText(form.kode, "Kode"),
      nama: requireText(form.nama, "Nama Kompetensi"),
    }),
    onSubmit: async (form) => {
      const saved = kompetensiId ? await updateKompetensi(kompetensiId, form) : await createKompetensi(form);
      router.push(`/dashboard/kompetensi/${saved.id}`);
    },
  });

  function setField<K extends keyof KompetensiFormValues>(key: K, value: KompetensiFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function setUraian(index: number, text: string) {
    setValues((prev) => ({
      ...prev,
      uraianLevel: prev.uraianLevel.map((item, i) => (i === index ? text : item)),
    }));
  }

  const rumpunOptions = rumpun.data?.map((item) => ({ value: item.id, label: item.nama })) ?? [];

  return (
    <FormPageLayout
      variant="plain"
      breadcrumb={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Master Kompetensi", href: "/dashboard/kompetensi" },
        { label: isEdit ? "Ubah Kompetensi" : "Tambah Kompetensi" },
      ]}
      title={isEdit ? "Ubah Kompetensi" : "Tambah Kompetensi"}
      description="Lengkapi identitas, skill & knowledge, dan uraian level kompetensi"
      backHref={kompetensiId ? `/dashboard/kompetensi/${kompetensiId}` : "/dashboard/kompetensi"}
      loading={detail.loading || rumpun.loading}
      loadingLabel="Memuat data kompetensi..."
      error={formError ?? detail.error ?? rumpun.error}
      saving={saving}
      submitLabel={isEdit ? "Simpan Perubahan" : "Simpan Kompetensi"}
      onSubmit={() => submit(values)}
    >
      {/* 1. Informasi Kompetensi ------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader title="Informasi Kompetensi" />

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Rumpun" required error={errors.rumpunId}>
            <Select
              value={values.rumpunId}
              invalid={Boolean(errors.rumpunId)}
              disabled={saving}
              placeholder="Pilih rumpun..."
              options={rumpunOptions}
              onChange={(event) => setField("rumpunId", event.target.value)}
            />
          </Field>

          <Field label="Kode" required error={errors.kode} hint="Unik di dalam rumpunnya, cth. TC-AGR-01">
            <Input
              value={values.kode}
              invalid={Boolean(errors.kode)}
              disabled={saving}
              maxLength={20}
              placeholder="Cth. TC-AGR-12"
              onChange={(event) => setField("kode", event.target.value)}
            />
          </Field>

          <Field label="Nama Kompetensi" required error={errors.nama}>
            <Input
              value={values.nama}
              invalid={Boolean(errors.nama)}
              disabled={saving}
              placeholder="Cth. Manajemen Pembibitan"
              onChange={(event) => setField("nama", event.target.value)}
            />
          </Field>

          <Field label="Nama (English)" error={errors.namaEn}>
            <Input
              value={values.namaEn}
              invalid={Boolean(errors.namaEn)}
              disabled={saving}
              placeholder="Cth. Nursery Management"
              onChange={(event) => setField("namaEn", event.target.value)}
            />
          </Field>

          <Field label="Definisi" error={errors.definisi} className="sm:col-span-2">
            <Textarea
              value={values.definisi}
              invalid={Boolean(errors.definisi)}
              disabled={saving}
              placeholder="Kemampuan untuk..."
              onChange={(event) => setField("definisi", event.target.value)}
            />
          </Field>
        </div>
      </Card>

      {/* 2. Skill & Knowledge -------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader title="Skill & Knowledge" description={BUTIR_HINT} />

        <div className="mt-5 space-y-5">
          <Field label={`Skill (${values.skill.length})`} error={errors.skill}>
            <TagInput
              splitOn="line"
              maxLength={255}
              value={values.skill}
              disabled={saving}
              invalid={Boolean(errors.skill)}
              placeholder="Cth. Perencanaan Pembibitan"
              onChange={(items) => setField("skill", items)}
            />
          </Field>

          <Field label={`Knowledge (${values.knowledge.length})`} error={errors.knowledge}>
            <TagInput
              splitOn="line"
              maxLength={255}
              value={values.knowledge}
              disabled={saving}
              invalid={Boolean(errors.knowledge)}
              placeholder="Cth. Teknik Pembibitan"
              onChange={(items) => setField("knowledge", items)}
            />
          </Field>

          <Field
            label={`Spesialisasi (${values.spesialisasi.length})`}
            error={errors.spesialisasi}
            hint="Opsional — hanya dipakai sebagian rumpun, mis. GCG atau Risk Management"
          >
            <TagInput
              splitOn="line"
              maxLength={255}
              value={values.spesialisasi}
              disabled={saving}
              invalid={Boolean(errors.spesialisasi)}
              placeholder="Cth. tata kelola BUMN"
              onChange={(items) => setField("spesialisasi", items)}
            />
          </Field>
        </div>
      </Card>

      {/* 3. Level Kompetensi --------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader
          title="Level Kompetensi"
          description="Uraikan perilaku yang diharapkan di tiap level, dari Dasar sampai Otoritas Strategis"
        />

        {errors.uraianLevel && <p className="mt-3 text-xs text-rose-500">{errors.uraianLevel}</p>}

        <div className="mt-5 space-y-4">
          {LEVEL_KOMPETENSI.map(({ level, label }, index) => (
            <div key={level} className="grid grid-cols-1 gap-2 sm:grid-cols-[11rem_1fr] sm:gap-4">
              <div className="pt-1">
                <Badge tone={LEVEL_TONE[level]}>Level {level}</Badge>
                <p className="mt-1.5 text-sm font-semibold text-slate-800">{label}</p>
              </div>
              <Textarea
                value={values.uraianLevel[index] ?? ""}
                disabled={saving}
                aria-label={`Uraian level ${level} ${label}`}
                placeholder={`Perilaku yang diharapkan di level ${label}...`}
                onChange={(event) => setUraian(index, event.target.value)}
              />
            </div>
          ))}
        </div>
      </Card>
    </FormPageLayout>
  );
}
