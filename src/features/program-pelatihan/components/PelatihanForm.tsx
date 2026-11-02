"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import { FormPageLayout } from "@/components/shared/FormPageLayout";
import {
  Card,
  CardHeader,
  Field,
  Input,
  SearchableSelect,
  Select,
  TagInput,
  Textarea,
  type SelectOption,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { requireText, requireSelection } from "@/lib/validation";
import { useFormValues } from "@/hooks/useFormValues";
import { searchVendorOptions } from "@/features/penyelenggara-pelatihan/api/vendor";
import {
  createTraining,
  getNextTrainingCode,
  getTraining,
  updateTraining,
} from "../api/pelatihan";
import {
  BIDANG_LABEL,
  JENIS_KOMPETENSI_LABEL,
  JENIS_PSDM_LABEL,
  toTrainingInput,
  type BidangPelatihan,
  type JenisKompetensi,
  type JenisPsdm,
  type Pelatihan,
  type PelatihanInput,
} from "../model/pelatihan";

/** Dropdown boleh kosong selama form belum diisi, jadi tipenya dilonggarkan. */
type FormValues = Omit<
  PelatihanInput,
  "jenisPsdm" | "jenisKompetensi" | "bidang"
> & {
  jenisPsdm: JenisPsdm | "";
  jenisKompetensi: JenisKompetensi | "";
  bidang: BidangPelatihan | "";
};

const emptyForm: FormValues = {
  kode: "",
  nama: "",
  penyelenggaraId: "",
  jenisPsdm: "",
  jenisKompetensi: "",
  bidang: "",
  deskripsi: "",
  tags: [],
  aktif: true,
};

// Nama field di backend berbeda dengan key form, jadi error 422 perlu dipetakan.
const FIELD_MAP = {
  // termasuk pesan unik "Kode program sudah dipakai pelatihan lain."
  code: "kode",
  name: "nama",
  vendor_id: "penyelenggaraId",
  hr_development_type: "jenisPsdm",
  competency_type: "jenisKompetensi",
  learning_sector: "bidang",
  description: "deskripsi",
  status: "aktif",
} as const;

/** Ubah peta nilai→label jadi opsi dropdown. */
function optionsFrom<T extends string>(
  labels: Record<T, string>,
): SelectOption[] {
  return (Object.keys(labels) as T[]).map((value) => ({
    value,
    label: labels[value],
  }));
}

/** Info saat jenis PSDM (kategori pembelajaran) program diganti; laporan lama memakai snapshot-nya. */
function pesanLaporanLama(jumlah: number): string {
  return `${jumlah} laporan lama tetap memakai kategori pembelajaran sebelumnya.`;
}

const JENIS_PSDM_OPTIONS = optionsFrom(JENIS_PSDM_LABEL);
const JENIS_KOMPETENSI_OPTIONS = optionsFrom(JENIS_KOMPETENSI_LABEL);
const BIDANG_OPTIONS = optionsFrom(BIDANG_LABEL);

interface PelatihanFormProps {
  mode: "create" | "edit";
  /** Wajib untuk mode edit */
  trainingId?: string;
}

export function PelatihanForm({ mode, trainingId }: PelatihanFormProps) {
  const router = useRouter();
  const isEdit = mode === "edit";

  const detail = useAsyncData(
    (signal) => getTraining(trainingId as string, signal),
    { deps: [trainingId], enabled: isEdit && Boolean(trainingId) },
  );


  const [values, setValues, dirty] = useFormValues<Pelatihan, FormValues>(
    detail.data,
    toTrainingInput,
    emptyForm,
  );

  // Pratinjau kode otomatis, mis. SERT-HC-294, ditampilkan sebagai placeholder
  // kalau Kode Program dikosongkan; butuh jenis PSDM dan jenis kompetensi.
  const kodeSiap =
    !isEdit && values.jenisPsdm !== "" && values.jenisKompetensi !== "";
  const kodeBaru = useAsyncData(
    (signal) =>
      getNextTrainingCode(
        values.jenisPsdm as JenisPsdm,
        values.jenisKompetensi as JenisKompetensi,
        signal,
      ),
    { deps: [values.jenisPsdm, values.jenisKompetensi], enabled: kodeSiap },
  );

  // `meta.existing_reports` dari respons simpan, dibaca pesan toast sesudahnya
  const laporanLama = useRef<number | null>(null);
  // kode yang benar-benar tersimpan, untuk pesan sukses
  const kodeTersimpan = useRef<string | null>(null);

  const { submit, saving, errors, formError } = useFormSubmit<FormValues>({
    fieldMap: FIELD_MAP,
    successMessage: (form) =>
      isEdit
        ? `Program "${form.nama}" berhasil disimpan${
            laporanLama.current
              ? `. ${pesanLaporanLama(laporanLama.current)}`
              : ""
          }`
        : `Program "${form.nama}" berhasil ditambahkan${
            kodeTersimpan.current ? ` dengan kode ${kodeTersimpan.current}` : ""
          }`,
    errorMessage: "Program gagal disimpan",
    validate: (form) => ({
      nama: requireText(form.nama, "Nama Pelatihan"),
      penyelenggaraId: requireSelection(
        form.penyelenggaraId,
        "Penyelenggara Pelatihan",
      ),
      jenisPsdm: requireSelection(form.jenisPsdm, "Jenis Pengembangan SDM"),
      jenisKompetensi: requireSelection(
        form.jenisKompetensi,
        "Jenis Kompetensi",
      ),
      bidang: requireSelection(form.bidang, "Bidang Pelatihan"),
    }),
    onSubmit: async (form) => {
      const input: PelatihanInput = {
        ...form,
        jenisPsdm: form.jenisPsdm as JenisPsdm,
        jenisKompetensi: form.jenisKompetensi as JenisKompetensi,
        bidang: form.bidang as BidangPelatihan,
      };

      if (isEdit && trainingId) {
        laporanLama.current = (
          await updateTraining(trainingId, input)
        ).laporanLama;
      } else {
        kodeTersimpan.current = (await createTraining(input)).kode;
      }

      router.push("/dashboard/program-pelatihan");
    },
  });

  function setField<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <FormPageLayout
      dirty={dirty}
      variant="plain"
      breadcrumb={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Program Pembelajaran", href: "/dashboard/program-pelatihan" },
        {
          label: isEdit
            ? "Edit Program Pembelajaran"
            : "Tambah Program Pembelajaran",
        },
      ]}
      title={
        isEdit
          ? "Edit Program Pembelajaran"
          : "Tambah Program Pembelajaran Baru"
      }
      description="Lengkapi Data Program Pembelajaran"
      backHref="/dashboard/program-pelatihan"
      loading={detail.loading}
      loadingLabel="Memuat data pelatihan..."
      error={formError ?? detail.error}
      saving={saving}
      submitLabel={isEdit ? "Simpan Perubahan" : "Simpan Pelatihan"}
      onSubmit={() => submit(values)}
    >
      <Card padding="roomy">
        <CardHeader title="Data Pelatihan" />

        <div className="mt-5 space-y-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <Field
              label="Kode Program"
              error={errors.kode}
              hint={
                isEdit && detail.data?.kode
                  ? "Kosongkan untuk tetap memakai kode lama"
                  : "Kosongkan untuk dibuat otomatis"
              }
            >
              <Input
                value={values.kode}
                invalid={Boolean(errors.kode)}
                disabled={saving}
                maxLength={40}
                className="font-medium uppercase tabular-nums placeholder:normal-case"
                placeholder={
                  isEdit
                    ? (detail.data?.kode ?? "Dibuat otomatis")
                    : !kodeSiap
                      ? "Otomatis setelah jenis dipilih"
                      : kodeBaru.loading
                        ? "Membuat kode..."
                        : (kodeBaru.data ?? "Dibuat otomatis")
                }
                onChange={(event) =>
                  // backend menyimpan dalam huruf besar; disamakan sejak diketik
                  setField("kode", event.target.value.toUpperCase())
                }
              />
            </Field>

            <Field label="Nama Pelatihan" required error={errors.nama}>
              <Input
                value={values.nama}
                invalid={Boolean(errors.nama)}
                disabled={saving}
                placeholder="Cth. Agribusiness Investment Management Series (AIMS)"
                onChange={(event) => setField("nama", event.target.value)}
              />
            </Field>
          </div>

          <Field
            label="Penyelenggara Pelatihan"
            required
            error={errors.penyelenggaraId}
          >
            <SearchableSelect
              value={values.penyelenggaraId}
              selectedLabel={detail.data?.penyelenggara}
              invalid={Boolean(errors.penyelenggaraId)}
              disabled={saving}
              searchPlaceholder="Cari nama, kota, atau email penyelenggara..."
              emptyMessage="Penyelenggara tidak ditemukan"
              loadOptions={searchVendorOptions}
              onChange={(value) => setField("penyelenggaraId", value)}
            />
          </Field>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field
              label="Jenis Pengembangan SDM"
              required
              error={errors.jenisPsdm}
            >
              <Select
                value={values.jenisPsdm}
                invalid={Boolean(errors.jenisPsdm)}
                disabled={saving}
                placeholder="Pilih..."
                options={JENIS_PSDM_OPTIONS}
                onChange={(event) =>
                  setField("jenisPsdm", event.target.value as JenisPsdm)
                }
              />
            </Field>

            <Field
              label="Jenis Kompetensi Pelatihan"
              required
              error={errors.jenisKompetensi}
            >
              <Select
                value={values.jenisKompetensi}
                invalid={Boolean(errors.jenisKompetensi)}
                disabled={saving}
                placeholder="Pilih..."
                options={JENIS_KOMPETENSI_OPTIONS}
                onChange={(event) =>
                  setField(
                    "jenisKompetensi",
                    event.target.value as JenisKompetensi,
                  )
                }
              />
            </Field>

            <Field label="Bidang Pelatihan" required error={errors.bidang}>
              <Select
                value={values.bidang}
                invalid={Boolean(errors.bidang)}
                disabled={saving}
                placeholder="Pilih..."
                options={BIDANG_OPTIONS}
                onChange={(event) =>
                  setField("bidang", event.target.value as BidangPelatihan)
                }
              />
            </Field>
          </div>

          <Field
            label="Tag Pelatihan"
            error={errors.tags}
            hint="Ketik satu kata lalu tekan spasi — kata itu langsung jadi tag."
          >
            <TagInput
              value={values.tags}
              disabled={saving}
              invalid={Boolean(errors.tags)}
              placeholder="Cth. digital agribisnis kepemimpinan"
              onChange={(tags) => setField("tags", tags)}
            />
          </Field>

          <Field label="Deskripsi Pelatihan" error={errors.deskripsi}>
            <Textarea
              value={values.deskripsi}
              invalid={Boolean(errors.deskripsi)}
              disabled={saving}
              placeholder="Deskripsi mengenai pelatihan"
              onChange={(event) => setField("deskripsi", event.target.value)}
            />
          </Field>
        </div>
      </Card>
    </FormPageLayout>
  );
}
