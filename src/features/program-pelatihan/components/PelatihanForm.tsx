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
  StaticValue,
  TagInput,
  Textarea,
  type SelectOption,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { requireText, requireSelection } from "@/lib/validation";
import { useFormValues } from "@/hooks/useFormValues";
import { getVendorList } from "@/features/penyelenggara-pelatihan/api/vendor";
import { getKategoriBiayaOptions } from "@/features/laporan-psdm/api/laporan";
import { JENIS_PROGRAM_BUDAYA } from "@/features/laporan-psdm/model/section";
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
type FormValues = Omit<PelatihanInput, "jenisPsdm" | "jenisKompetensi" | "bidang"> & {
  jenisPsdm: JenisPsdm | "";
  jenisKompetensi: JenisKompetensi | "";
  bidang: BidangPelatihan | "";
};

const emptyForm: FormValues = {
  nama: "",
  penyelenggaraId: "",
  jenisPsdm: "",
  kategoriPembiayaan: "",
  jenisKompetensi: "",
  bidang: "",
  deskripsi: "",
  tags: [],
  aktif: true,
};

// Nama field di backend berbeda dengan key form, jadi error 422 perlu dipetakan.
const FIELD_MAP = {
  name: "nama",
  vendor_id: "penyelenggaraId",
  hr_development_type: "jenisPsdm",
  rkap_category_id: "kategoriPembiayaan",
  competency_type: "jenisKompetensi",
  learning_sector: "bidang",
  description: "deskripsi",
  status: "aktif",
} as const;

/** Ubah peta nilai→label jadi opsi dropdown. */
function optionsFrom<T extends string>(labels: Record<T, string>): SelectOption[] {
  return (Object.keys(labels) as T[]).map((value) => ({
    value,
    label: labels[value],
  }));
}

/**
 * Cari penyelenggara di server (nama, kota, atau email), 50 teratas urut
 * nama. Dicari di server, bukan disaring di browser, supaya tetap ringan
 * walau jumlah vendor ribuan.
 */
async function cariPenyelenggara(query: string, signal: AbortSignal): Promise<SelectOption[]> {
  const { rows } = await getVendorList(
    { search: query || undefined, perPage: 50, sort: "name", direction: "asc" },
    signal,
  );
  return rows.map((row) => ({ value: row.id, label: row.nama }));
}

/** Info saat kategori pembiayaan program diganti, mis. "12 laporan lama tetap di kategori sebelumnya." */
function pesanLaporanLama(jumlah: number): string {
  return `${jumlah} laporan lama tetap di kategori sebelumnya.`;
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


  // Kategori pembiayaan program; laporan PSDM program ini mewarisinya
  const kategori = useAsyncData(getKategoriBiayaOptions);

  const [values, setValues, dirty] = useFormValues<Pelatihan, FormValues>(
    detail.data,
    toTrainingInput,
    emptyForm,
  );

  // Pratinjau kode program baru, mis. SERT-HC-294; butuh jenis PSDM dan
  // jenis kompetensi. Saat edit, kode lama dipakai dan tidak diganti.
  const kodeSiap = !isEdit && values.jenisPsdm !== "" && values.jenisKompetensi !== "";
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
        ? `Pelatihan "${form.nama}" berhasil disimpan${
            laporanLama.current ? `. ${pesanLaporanLama(laporanLama.current)}` : ""
          }`
        : `Pelatihan "${form.nama}" berhasil ditambahkan${
            kodeTersimpan.current ? ` dengan kode ${kodeTersimpan.current}` : ""
          }`,
    errorMessage: "Pelatihan gagal disimpan",
    validate: (form) => ({
      nama: requireText(form.nama, "Nama Pelatihan"),
      penyelenggaraId: requireSelection(form.penyelenggaraId, "Penyelenggara Pelatihan"),
      jenisPsdm: requireSelection(form.jenisPsdm, "Jenis Pengembangan SDM"),
      // Program Budaya selalu berkategori Program Budaya Perusahaan (diisi backend)
      kategoriPembiayaan:
        form.jenisPsdm === JENIS_PROGRAM_BUDAYA
          ? undefined
          : requireSelection(form.kategoriPembiayaan, "Kategori Pembiayaan"),
      jenisKompetensi: requireSelection(form.jenisKompetensi, "Jenis Kompetensi"),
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
        laporanLama.current = (await updateTraining(trainingId, input)).laporanLama;
      } else {
        kodeTersimpan.current = (await createTraining(input)).kode;
      }

      router.push("/dashboard/program-pelatihan");
    },
  });

  function setField<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  const programBudaya = values.jenisPsdm === JENIS_PROGRAM_BUDAYA;
  // Kategori diganti saat edit: laporan lama tetap di kategori sebelumnya
  // (snapshot), tidak ada pemindahan massal.
  const kategoriDiganti =
    isEdit &&
    !programBudaya &&
    Boolean(detail.data?.jumlahRealisasi) &&
    values.kategoriPembiayaan !== (detail.data?.kategoriPembiayaanId ?? "");
  // Kategori lama program yang kini tidak bisa dipilih tetap ditampilkan
  // supaya tidak hilang.
  const kategoriOptions: SelectOption[] = [...(kategori.data ?? [])];
  if (
    detail.data?.kategoriPembiayaanId &&
    kategori.data &&
    !kategoriOptions.some((option) => option.value === detail.data?.kategoriPembiayaanId)
  ) {
    kategoriOptions.push({
      value: detail.data.kategoriPembiayaanId,
      label: detail.data.kategoriPembiayaan ?? "Kategori lama",
    });
  }

  return (
    <FormPageLayout
      dirty={dirty}
      variant="plain"
      breadcrumb={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Program Pelatihan", href: "/dashboard/program-pelatihan" },
        { label: isEdit ? "Edit Program Pelatihan" : "Tambah Program Pelatihan" },
      ]}
      title={
        isEdit ? "Edit Program Pelatihan" : "Tambah Program Pelatihan Baru"
      }
      description="Lengkapi Data Program Pelatihan"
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
              hint={
                isEdit
                  ? "Kode tetap setelah disimpan; dipakai mencocokkan upload laporan PSDM"
                  : "Otomatis dari Jenis Pengembangan SDM dan Jenis Kompetensi, nomornya meneruskan kode terakhir"
              }
            >
              <StaticValue
                className="font-medium tabular-nums"
                placeholder={
                  isEdit
                    ? "Dibuat otomatis saat disimpan"
                    : !kodeSiap
                      ? "Terisi setelah jenis dipilih"
                      : kodeBaru.loading
                        ? "Membuat kode..."
                        : "Dibuat otomatis saat disimpan"
                }
              >
                {isEdit ? detail.data?.kode : kodeSiap ? kodeBaru.data : null}
              </StaticValue>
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

          <Field label="Penyelenggara Pelatihan" required error={errors.penyelenggaraId}>
            <SearchableSelect
              value={values.penyelenggaraId}
              selectedLabel={detail.data?.penyelenggara}
              invalid={Boolean(errors.penyelenggaraId)}
              disabled={saving}
              searchPlaceholder="Cari nama, kota, atau email penyelenggara..."
              emptyMessage="Penyelenggara tidak ditemukan"
              loadOptions={cariPenyelenggara}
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
              label="Kategori Pembiayaan"
              required={!programBudaya}
              error={errors.kategoriPembiayaan}
              hint={
                programBudaya
                  ? "Program Budaya selalu dibiayai anggaran Program Budaya Perusahaan"
                  : kategoriDiganti
                    ? `${pesanLaporanLama(detail.data?.jumlahRealisasi ?? 0)} Hanya laporan baru yang memakai kategori ini.`
                    : "Anggaran yang membiayai program ini; laporan PSDM program ini mengikuti kategori ini"
              }
            >
              <Select
                value={programBudaya ? "" : values.kategoriPembiayaan}
                invalid={Boolean(errors.kategoriPembiayaan)}
                disabled={saving || programBudaya || kategori.loading}
                placeholder={
                  programBudaya
                    ? "Program Budaya Perusahaan"
                    : kategori.loading
                      ? "Memuat kategori..."
                      : "Pilih..."
                }
                options={kategoriOptions}
                onChange={(event) => setField("kategoriPembiayaan", event.target.value)}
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
                  setField("jenisKompetensi", event.target.value as JenisKompetensi)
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

            <Field label="Status" error={errors.aktif}>
              <Select
                value={values.aktif ? "1" : "0"}
                disabled={saving}
                options={[
                  { value: "1", label: "Aktif" },
                  { value: "0", label: "Non-aktif" },
                ]}
                onChange={(event) => setField("aktif", event.target.value === "1")}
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
