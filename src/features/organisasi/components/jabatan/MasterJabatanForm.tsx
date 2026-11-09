"use client";

import { useRouter } from "next/navigation";
import { FormPageLayout } from "@/components/shared/FormPageLayout";
import { Field, Input, Select } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useFormValues } from "@/hooks/useFormValues";
import { requireText } from "@/lib/validation";
import { getJobFunctions, getJobGroups } from "../../api/masterData";
import {
  createPositionTitle,
  getPositionTitle,
  updatePositionTitle,
} from "../../api/positionTitle";
import { toSelectOptions } from "../../model/masterData";
import {
  BOD_LEVELS,
  bodLevelLabel,
  toJabatanInput,
  type Jabatan,
  type JabatanInput,
} from "../../model/positionTitle";

const LEVEL_OPTIONS = BOD_LEVELS.map((level) => ({
  value: String(level),
  label: bodLevelLabel(level),
}));

const emptyValues: JabatanInput = {
  kode: "",
  nama: "",
  namaSap: "",
  level: "",
  jobGroupId: "",
  jobFunctionId: "",
};

// Nama field di backend berbeda dengan key form, jadi error 422 perlu dipetakan.
const FIELD_MAP = {
  code: "kode",
  name: "nama",
  name_sap: "namaSap",
  level_bod: "level",
  job_group_id: "jobGroupId",
  job_function_id: "jobFunctionId",
} as const;

const LIST_HREF = "/dashboard/organisasi/jabatan";

interface MasterJabatanFormProps {
  mode: "create" | "edit";
  /** Wajib untuk mode edit */
  jabatanId?: string;
}

export function MasterJabatanForm({ mode, jabatanId }: MasterJabatanFormProps) {
  const router = useRouter();
  const isEdit = mode === "edit";

  const detail = useAsyncData(
    (signal) => getPositionTitle(jabatanId as string, signal),
    { deps: [jabatanId], enabled: isEdit && Boolean(jabatanId) },
  );
  const { data: jobGroups } = useAsyncData(getJobGroups);
  const { data: jobFunctions } = useAsyncData(getJobFunctions);

  const [values, setValues, dirty] = useFormValues<Jabatan, JabatanInput>(
    detail.data,
    toJabatanInput,
    emptyValues,
  );

  const { submit, saving, errors, formError } = useFormSubmit<JabatanInput>({
    fieldMap: FIELD_MAP,
    successMessage: (form) =>
      isEdit
        ? `Jabatan "${form.nama}" berhasil disimpan`
        : `Jabatan "${form.nama}" berhasil ditambahkan`,
    errorMessage: "Jabatan gagal disimpan",
    validate: (form) => ({
      kode: requireText(form.kode, "Code"),
      nama: requireText(form.nama, "Nama Jabatan"),
    }),
    onSubmit: async (form) => {
      if (isEdit && jabatanId) {
        await updatePositionTitle(jabatanId, form);
      } else {
        await createPositionTitle(form);
      }

      router.push(LIST_HREF);
    },
  });

  function setField<K extends keyof JabatanInput>(key: K, value: JabatanInput[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  const jumlahPegawai = detail.data?.jumlahPegawai ?? 0;

  return (
    <FormPageLayout
      dirty={dirty}
      breadcrumb={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Organisasi", href: "/dashboard/organisasi" },
        { label: "Master Jabatan", href: LIST_HREF },
        { label: isEdit ? "Edit Jabatan" : "Tambah Jabatan" },
      ]}
      title={isEdit ? "Edit Jabatan" : "Tambah Jabatan Baru"}
      description={
        isEdit && jumlahPegawai > 0
          ? `Jabatan ini dipegang ${jumlahPegawai} pegawai — perubahan langsung berlaku untuk mereka.`
          : "Lengkapi kode, nama, level BOD, job group, dan job function jabatan"
      }
      backHref={LIST_HREF}
      loading={detail.loading}
      loadingLabel="Memuat data jabatan..."
      error={formError ?? detail.error}
      saving={saving}
      submitLabel={isEdit ? "Simpan Perubahan" : "Simpan Jabatan"}
      onSubmit={() => submit(values)}
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Code" required error={errors.kode}>
          <Input
            invalid={Boolean(errors.kode)}
            disabled={saving}
            value={values.kode}
            placeholder="Cth. ADM-ADM-PGD"
            onChange={(event) => setField("kode", event.target.value)}
          />
        </Field>

        <Field label="Level BOD" error={errors.level}>
          <Select
            invalid={Boolean(errors.level)}
            disabled={saving}
            value={values.level}
            placeholder="Belum ditentukan"
            options={LEVEL_OPTIONS}
            onChange={(event) => setField("level", event.target.value)}
          />
        </Field>
      </div>

      <Field label="Nama Jabatan" required error={errors.nama}>
        <Input
          invalid={Boolean(errors.nama)}
          disabled={saving}
          value={values.nama}
          placeholder="Cth. Admin Administrasi Pengadaan"
          onChange={(event) => setField("nama", event.target.value)}
        />
      </Field>

      <Field
        label="Nama SAP"
        error={errors.namaSap}
        hint="Nama jabatan seperti tercatat di SAP, kalau berbeda dari nama di atas."
      >
        <Input
          invalid={Boolean(errors.namaSap)}
          disabled={saving}
          value={values.namaSap}
          placeholder="Cth. Admin Adm Pengadaan"
          onChange={(event) => setField("namaSap", event.target.value)}
        />
      </Field>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Job Group" error={errors.jobGroupId}>
          <Select
            invalid={Boolean(errors.jobGroupId)}
            disabled={saving}
            value={values.jobGroupId}
            placeholder="Belum ditentukan"
            options={toSelectOptions(jobGroups ?? [])}
            onChange={(event) => setField("jobGroupId", event.target.value)}
          />
        </Field>

        <Field label="Job Function" error={errors.jobFunctionId}>
          <Select
            invalid={Boolean(errors.jobFunctionId)}
            disabled={saving}
            value={values.jobFunctionId}
            placeholder="Belum ditentukan"
            options={toSelectOptions(jobFunctions ?? [])}
            onChange={(event) => setField("jobFunctionId", event.target.value)}
          />
        </Field>
      </div>
    </FormPageLayout>
  );
}
