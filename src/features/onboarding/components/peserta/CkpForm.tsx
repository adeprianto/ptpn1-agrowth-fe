"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, UserCheck, UserPlus } from "lucide-react";
import { FormErrorSummary, type FormErrorField } from "@/components/shared/FormErrorSummary";
import { FormPageLayout } from "@/components/shared/FormPageLayout";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  SearchableSelect,
  SegmentedControl,
  Select,
  StaticValue,
  Textarea,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useFormValues } from "@/hooks/useFormValues";
import { requireSelection, requireText } from "@/lib/validation";
import {
  createParticipant,
  getEntityOptions,
  getOnboardingOptions,
  getParticipant,
  lookupEmployees,
  searchPositionTitles,
  updateParticipant,
} from "../../api/onboardingApi";
import { useBatchSelection } from "../../hooks/useBatchSelection";
import { ONBOARDING_CRUMBS, onboardingRoutes } from "../../routes";
import type {
  EmployeeLookupItem,
  Gender,
  OnboardingField,
  ParticipantDetail,
  ParticipantPayload,
  RecruitmentSource,
  Religion,
  Strata,
} from "../../types/onboarding";
import { formatDate } from "../../utils/phase";

/** Semua isian disimpan sebagai string; key sama dengan nama field API supaya error 422 langsung cocok. */
interface CkpFormValues {
  batch_id: string;
  recruitment_source: RecruitmentSource;
  employee_id: string;
  recruitment_origin: string;
  previous_entity_id: string;
  previous_entity_operational_id: string;
  previous_position_title_id: string;
  previous_field: string;
  nik_sap: string;
  nik: string;
  nama_lengkap: string;
  jenis_kelamin: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  agama: string;
  strata: string;
  jurusan: string;
  universitas: string;
  current_field: string;
  phone: string;
  ktp_address: string;
  domicile_address: string;
}

const EMPTY_FORM: CkpFormValues = {
  batch_id: "",
  recruitment_source: "internal",
  employee_id: "",
  recruitment_origin: "",
  previous_entity_id: "",
  previous_entity_operational_id: "",
  previous_position_title_id: "",
  previous_field: "",
  nik_sap: "",
  nik: "",
  nama_lengkap: "",
  jenis_kelamin: "",
  tempat_lahir: "",
  tanggal_lahir: "",
  agama: "",
  strata: "",
  jurusan: "",
  universitas: "",
  current_field: "",
  phone: "",
  ktp_address: "",
  domicile_address: "",
};

const toNumber = (value: string) => (value ? Number(value) : null);

/** Detail CKP → isian form edit; nilai kosong jadi "". */
function toFormValues(d: ParticipantDetail): CkpFormValues {
  const s = (value: string | number | null | undefined) => (value === null || value === undefined ? "" : String(value));
  return {
    batch_id: s(d.batch?.id),
    recruitment_source: d.recruitment_source.value,
    employee_id: s(d.employee_id),
    recruitment_origin: s(d.recruitment_origin),
    previous_entity_id: s(d.origin?.entity?.id),
    previous_entity_operational_id: s(d.origin?.entity_operational_id),
    previous_position_title_id: s(d.origin?.position_title?.id),
    previous_field: s(d.previous_field?.value),
    nik_sap: d.nik_sap,
    nik: s(d.nik),
    nama_lengkap: d.nama_lengkap,
    jenis_kelamin: d.jenis_kelamin,
    tempat_lahir: s(d.tempat_lahir),
    tanggal_lahir: s(d.tanggal_lahir),
    agama: s(d.agama?.value),
    strata: s(d.strata?.value),
    jurusan: s(d.jurusan),
    universitas: s(d.universitas),
    current_field: s(d.current_field?.value),
    phone: s(d.phone),
    ktp_address: s(d.ktp_address),
    domicile_address: s(d.domicile_address),
  };
}

function toPayload(v: CkpFormValues): ParticipantPayload {
  const internal = v.recruitment_source === "internal";
  return {
    batch_id: Number(v.batch_id),
    recruitment_source: v.recruitment_source,
    employee_id: internal ? toNumber(v.employee_id) : null,
    recruitment_origin: internal ? null : v.recruitment_origin.trim(),
    previous_entity_id: internal ? toNumber(v.previous_entity_id) : null,
    previous_entity_operational_id: internal ? toNumber(v.previous_entity_operational_id) : null,
    previous_position_title_id: internal ? toNumber(v.previous_position_title_id) : null,
    previous_field: internal ? ((v.previous_field || null) as OnboardingField | null) : null,
    nik_sap: v.nik_sap.trim(),
    nik: v.nik.trim() || null,
    nama_lengkap: v.nama_lengkap.trim(),
    jenis_kelamin: v.jenis_kelamin as Gender,
    // kosong hanya bisa lolos saat edit (validasi tambah mewajibkannya)
    tempat_lahir: v.tempat_lahir.trim() || null,
    tanggal_lahir: v.tanggal_lahir || null,
    agama: (v.agama || null) as Religion | null,
    strata: (v.strata || null) as Strata | null,
    jurusan: v.jurusan.trim() || null,
    universitas: v.universitas.trim() || null,
    current_field: (v.current_field || null) as OnboardingField | null,
    phone: v.phone.trim() || null,
    ktp_address: v.ktp_address.trim() || null,
    domicile_address: v.domicile_address.trim() || null,
  };
}

/** Isian yang bisa error, urut seperti di form, untuk ringkasan error di atas form. */
const ERROR_FIELDS: Partial<Record<keyof CkpFormValues, FormErrorField>> = {
  batch_id: { label: "Batch", id: "batch_id" },
  employee_id: { label: "Cari pegawai", id: "employee_id" },
  previous_entity_id: { label: "Entitas asal", id: "previous_entity_id" },
  recruitment_origin: { label: "Asal rekrutmen", id: "recruitment_origin" },
  nik_sap: { label: "NIK SAP", id: "nik_sap" },
  nama_lengkap: { label: "Nama lengkap", id: "nama_lengkap" },
  jenis_kelamin: { label: "Jenis kelamin", id: "jenis_kelamin" },
  tempat_lahir: { label: "Tempat lahir", id: "tempat_lahir" },
  tanggal_lahir: { label: "Tanggal lahir", id: "tanggal_lahir" },
  agama: { label: "Agama", id: "agama" },
  strata: { label: "Strata", id: "strata" },
  nik: { label: "NIK (KTP)", id: "nik" },
  phone: { label: "Nomor HP", id: "phone" },
  ktp_address: { label: "Alamat KTP", id: "ktp_address" },
  domicile_address: { label: "Alamat domisili", id: "domicile_address" },
};

const GENDER_OPTIONS = [
  { value: "L", label: "Laki-laki" },
  { value: "P", label: "Perempuan" },
];

interface CkpFormProps {
  initialBatchId: number | null;
  /** Diisi = mode edit CKP ini */
  participantId?: number;
}

/**
 * Tambah atau edit CKP: data diri dan asal saja. Lokasi tiap tahap (progress) diisi
 * bertahap dari halaman detail setelah CKP tersimpan.
 *
 * Saat edit, isian yang wajib saat tambah (kelahiran, strata, alamat, entitas asal) boleh
 * kosong, karena CKP hasil impor Excel sering belum punya datanya.
 */
export function CkpForm({ initialBatchId, participantId }: CkpFormProps) {
  const router = useRouter();
  const isEdit = participantId !== undefined;
  const { batches, batchId } = useBatchSelection(initialBatchId);
  const options = useAsyncData(async (signal) => (await getOnboardingOptions(signal)).data);
  const entities = useAsyncData(async (signal) => (await getEntityOptions(signal)).data);
  const detail = useAsyncData(async (signal) => (await getParticipant(participantId as number, signal)).data, {
    deps: [participantId],
    enabled: isEdit,
  });
  // jabatan dicari ke server; label pilihan disimpan supaya tetap tampil setelah dipilih
  const [positionLabel, setPositionLabel] = useState<string | null>(null);

  const [values, setValues, dirty, autofill] = useFormValues<ParticipantDetail, CkpFormValues>(
    detail.data ?? null,
    toFormValues,
    EMPTY_FORM,
  );
  const [employee, setEmployee] = useState<EmployeeLookupItem | null>(null);
  const [manual, setManual] = useState(false);

  // batch bawaan (dari URL atau batch berjalan) diisi otomatis sekali; edit memakai batch CKP-nya
  if (!isEdit && !values.batch_id && batchId !== null) {
    autofill((prev) => ({ ...prev, batch_id: String(batchId) }));
  }

  const isInternal = values.recruitment_source === "internal";
  // edit langsung menampilkan isian asal; pencarian pegawai hanya untuk CKP baru
  const showOrigin = isEdit || employee !== null || manual;
  const required = !isEdit;
  const ckpName = detail.data?.nama_lengkap;
  const backHref = isEdit ? onboardingRoutes.pesertaDetail(participantId) : onboardingRoutes.pesertaList(batchId);

  const { submit, saving, errors, formError, setErrors } = useFormSubmit<CkpFormValues>({
    successMessage: (form) => `CKP "${form.nama_lengkap}" berhasil ${isEdit ? "diperbarui" : "ditambahkan"}`,
    errorMessage: "CKP gagal disimpan",
    validate: (form) => ({
      batch_id: requireSelection(form.batch_id, "Batch"),
      recruitment_origin:
        form.recruitment_source === "eksternal" ? requireText(form.recruitment_origin, "Asal rekrutmen") : undefined,
      // Entitas asal baru tampil setelah pegawai dipilih atau isian manual dicentang,
      // jadi sebelum itu errornya ditempel ke pencarian pegawai yang terlihat.
      employee_id:
        !isEdit && form.recruitment_source === "internal" && !employee && !manual
          ? "Pilih pegawai, atau centang isian manual kalau pegawai tidak ditemukan"
          : undefined,
      previous_entity_id:
        required && form.recruitment_source === "internal" && showOrigin
          ? requireSelection(form.previous_entity_id, "Entitas asal")
          : undefined,
      nik_sap: requireText(form.nik_sap, "NIK SAP"),
      nama_lengkap: requireText(form.nama_lengkap, "Nama lengkap"),
      jenis_kelamin: requireSelection(form.jenis_kelamin, "Jenis kelamin"),
      ...(required && {
        tempat_lahir: requireText(form.tempat_lahir, "Tempat lahir"),
        tanggal_lahir: requireText(form.tanggal_lahir, "Tanggal lahir"),
        strata: requireSelection(form.strata, "Strata"),
        ktp_address: requireText(form.ktp_address, "Alamat KTP"),
        domicile_address: requireText(form.domicile_address, "Alamat domisili"),
      }),
    }),
    onSubmit: async (form) => {
      const res = isEdit
        ? await updateParticipant(participantId, toPayload(form))
        : await createParticipant(toPayload(form));
      router.push(onboardingRoutes.pesertaDetail(res.data.id));
    },
  });

  function setField<K extends keyof CkpFormValues>(key: K, value: CkpFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function setPreviousEntity(entityId: string) {
    const entity = entities.data?.find((e) => String(e.id) === entityId);
    setValues((prev) => ({
      ...prev,
      previous_entity_id: entityId,
      previous_entity_operational_id: entity?.operationals[0] ? String(entity.operationals[0].id) : "",
    }));
  }

  /** Error "pilih pegawai" selesai begitu pegawai dipilih atau isian manual dibuka. */
  function clearEmployeeError() {
    if (errors.employee_id) setErrors({ ...errors, employee_id: undefined });
  }

  /** Snapshot data pegawai ke form; semua tetap bisa diubah. */
  function pickEmployee(item: EmployeeLookupItem) {
    setEmployee(item);
    setManual(false);
    clearEmployeeError();
    setValues((prev) => ({
      ...prev,
      employee_id: String(item.employee_id),
      nik_sap: item.nik_sap,
      nama_lengkap: item.nama_lengkap,
      jenis_kelamin: item.jenis_kelamin ?? "",
      tempat_lahir: item.tempat_lahir ?? "",
      tanggal_lahir: item.tanggal_lahir ?? "",
      previous_entity_id: item.entity ? String(item.entity.id) : "",
      previous_entity_operational_id: item.entity_operational ? String(item.entity_operational.id) : "",
      previous_position_title_id: item.position_title ? String(item.position_title.id) : "",
    }));
    setPositionLabel(item.position_title?.name ?? null);
  }

  function clearEmployee() {
    setEmployee(null);
    setField("employee_id", "");
  }

  // hasil cari pegawai disimpan supaya objeknya bisa dipakai saat dipilih
  const [lookup, setLookup] = useState<EmployeeLookupItem[]>([]);
  async function loadEmployees(query: string, signal: AbortSignal) {
    // pencarian lama dibatalkan, jadi hasilnya tidak menimpa `lookup` milik pencarian terbaru
    const res = await lookupEmployees(query, signal);
    setLookup(res.data);
    return res.data.map((e) => ({
      value: String(e.employee_id),
      label: `${e.nama_lengkap} · ${e.nik_sap}${e.entity ? ` · ${e.entity.name}` : ""}`,
    }));
  }

  const selectedEntity = entities.data?.find((e) => String(e.id) === values.previous_entity_id);
  const fieldOptions = options.data?.fields.map((f) => ({ value: f.value, label: f.label })) ?? [];
  // entitas & jabatan tersimpan bisa tidak ada di daftar pilihan (kantor regional/HO, jabatan belum dicari)
  const savedOrigin = detail.data?.origin;
  const entityLabel =
    employee?.entity && String(employee.entity.id) === values.previous_entity_id
      ? employee.entity.name
      : savedOrigin?.entity && String(savedOrigin.entity.id) === values.previous_entity_id
        ? savedOrigin.entity.name
        : null;
  const positionSelectedLabel =
    positionLabel ??
    (savedOrigin?.position_title && String(savedOrigin.position_title.id) === values.previous_position_title_id
      ? savedOrigin.position_title.name
      : null);

  return (
    <FormPageLayout
      dirty={dirty}
      variant="plain"
      breadcrumb={[
        ...ONBOARDING_CRUMBS,
        { label: "Calon Karyawan Pimpinan", href: onboardingRoutes.pesertaList(detail.data?.batch?.id ?? batchId) },
        ...(isEdit
          ? [{ label: ckpName ?? "CKP", href: backHref }, { label: "Edit" }]
          : [{ label: "Tambah CKP" }]),
      ]}
      title={isEdit ? "Edit CKP" : "Tambah CKP"}
      description={
        isEdit
          ? "Perbaiki data diri dan asal CKP. Isian yang belum ada datanya boleh dibiarkan kosong."
          : "Data diri dan asal Calon Karyawan Pimpinan. Lokasi tiap tahap diisi dari halaman detail setelah tersimpan."
      }
      backHref={backHref}
      loading={isEdit && !detail.data && !detail.error}
      loadingLabel="Memuat data CKP..."
      error={formError ?? detail.error}
      saving={saving}
      submitLabel={isEdit ? "Simpan perubahan" : "Simpan CKP"}
      onSubmit={() => submit(values)}
    >
      <FormErrorSummary errors={errors} fields={ERROR_FIELDS} />

      <Card>
        <CardHeader title="Batch dan sumber rekrutmen" />
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Field label="Batch" required htmlFor="batch_id" error={errors.batch_id}>
            <Select
              id="batch_id"
              value={values.batch_id}
              onChange={(e) => setField("batch_id", e.target.value)}
              placeholder="Pilih batch"
              invalid={Boolean(errors.batch_id)}
              options={batches.map((b) => ({ value: String(b.id), label: b.name }))}
            />
          </Field>
          <Field label="Sumber rekrutmen" required>
            <SegmentedControl
              columns={2}
              value={values.recruitment_source}
              onChange={(source) => {
                setField("recruitment_source", source);
                // isian asal berganti total, jadi error isian asal yang lama tidak berlaku lagi
                if (errors.employee_id || errors.previous_entity_id || errors.recruitment_origin) {
                  setErrors({ ...errors, employee_id: undefined, previous_entity_id: undefined, recruitment_origin: undefined });
                }
              }}
              options={[
                { value: "internal", label: "Internal (pegawai)", icon: UserCheck },
                { value: "eksternal", label: "Eksternal", icon: UserPlus },
              ]}
            />
          </Field>
        </div>
      </Card>

      {isInternal ? (
        <Card>
          <CardHeader
            title="Pegawai asal"
            description={
              isEdit
                ? "Entitas asal, jabatan, dan bidang sebelum mengikuti CKP."
                : "Pilih dari data pegawai; data diri, entitas asal, dan jabatan terisi otomatis dan tetap bisa diubah."
            }
          />
          <div className="mt-4 space-y-4">
            {!isEdit && !manual && !employee && (
              <Field
                label="Cari pegawai"
                required
                htmlFor="employee_id"
                error={errors.employee_id}
                hint="Ketik minimal 2 huruf nama atau NIK SAP."
              >
                <SearchableSelect
                  id="employee_id"
                  invalid={Boolean(errors.employee_id)}
                  value=""
                  loadOptions={loadEmployees}
                  onChange={(value) => {
                    const item = lookup.find((e) => String(e.employee_id) === value);
                    if (item) pickEmployee(item);
                  }}
                  placeholder="Cari nama atau NIK SAP pegawai"
                  searchPlaceholder="Mis. Budi atau 10234567"
                  emptyMessage="Pegawai tidak ditemukan. Gunakan isian manual."
                />
              </Field>
            )}

            {employee && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-200 bg-primary-50 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-primary-950">{employee.nama_lengkap}</p>
                  <p className="text-sm text-primary-800">
                    NIK SAP {employee.nik_sap} · {employee.position_title?.name ?? "Jabatan -"} ·{" "}
                    {[employee.entity?.name, employee.regional?.name].filter(Boolean).join(", ")}
                  </p>
                  <p className="text-xs text-primary-800">Lahir {employee.tempat_lahir ?? "-"}, {formatDate(employee.tanggal_lahir)}</p>
                </div>
                <Button variant="outline" size="sm" icon={Search} onClick={clearEmployee}>
                  Ganti pegawai
                </Button>
              </div>
            )}

            {!isEdit && !employee && (
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={manual}
                  onChange={(e) => {
                    setManual(e.target.checked);
                    if (e.target.checked) clearEmployeeError();
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500/30"
                />
                Pegawai tidak ditemukan, isi data asal secara manual
              </label>
            )}

            {showOrigin && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Entitas asal" required={required} htmlFor="previous_entity_id" error={errors.previous_entity_id}>
                  <SearchableSelect
                    id="previous_entity_id"
                    value={values.previous_entity_id}
                    onChange={setPreviousEntity}
                    options={entities.data?.map((e) => ({ value: String(e.id), label: `${e.name} · ${e.regional?.name ?? "-"}` })) ?? []}
                    // pegawai kantor regional/HO tidak ada di daftar unit; namanya tetap ditampilkan
                    selectedLabel={entityLabel}
                    placeholder="Pilih entitas"
                    searchPlaceholder="Cari nama unit..."
                    invalid={Boolean(errors.previous_entity_id)}
                  />
                </Field>
                <Field label="Komoditas" htmlFor="previous_entity_operational_id" hint="Mengikuti entitas asal">
                  {selectedEntity && selectedEntity.operationals.length > 1 ? (
                    <Select
                      id="previous_entity_operational_id"
                      value={values.previous_entity_operational_id}
                      onChange={(e) => setField("previous_entity_operational_id", e.target.value)}
                      options={selectedEntity.operationals.map((o) => ({ value: String(o.id), label: o.commodity }))}
                    />
                  ) : (
                    <StaticValue placeholder="Pilih entitas asal dulu">
                      {selectedEntity?.operationals[0]?.commodity}
                    </StaticValue>
                  )}
                </Field>
                <Field label="Jabatan sebelumnya" htmlFor="previous_position_title_id">
                  <SearchableSelect
                    id="previous_position_title_id"
                    value={values.previous_position_title_id}
                    onChange={(value, option) => {
                      setField("previous_position_title_id", value);
                      setPositionLabel(option?.label ?? null);
                    }}
                    loadOptions={searchPositionTitles}
                    selectedLabel={positionSelectedLabel}
                    placeholder="Pilih jabatan"
                    searchPlaceholder="Cari nama jabatan..."
                    emptyMessage="Jabatan tidak ditemukan."
                  />
                </Field>
                <Field label="Bidang sebelumnya" htmlFor="previous_field">
                  <Select
                    id="previous_field"
                    value={values.previous_field}
                    onChange={(e) => setField("previous_field", e.target.value)}
                    placeholder="Pilih bidang"
                    options={fieldOptions}
                  />
                </Field>
              </div>
            )}
          </div>
        </Card>
      ) : (
        <Card>
          <CardHeader title="Asal rekrutmen" description="Peserta eksternal tidak punya entitas dan jabatan sebelumnya." />
          <Field
            label="Asal rekrutmen"
            required
            htmlFor="recruitment_origin"
            error={errors.recruitment_origin}
            hint="Mis. Rekrutmen Kampus ITB, Job Fair BUMN 2025"
            className="mt-4 lg:w-1/2"
          >
            <Input
              id="recruitment_origin"
              value={values.recruitment_origin}
              onChange={(e) => setField("recruitment_origin", e.target.value)}
              invalid={Boolean(errors.recruitment_origin)}
            />
          </Field>
        </Card>
      )}

      <Card>
        <CardHeader title="Data diri" />
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="NIK SAP" required htmlFor="nik_sap" error={errors.nik_sap}>
            <Input id="nik_sap" inputMode="numeric" value={values.nik_sap} onChange={(e) => setField("nik_sap", e.target.value)} invalid={Boolean(errors.nik_sap)} />
          </Field>
          <Field label="Nama lengkap" required htmlFor="nama_lengkap" error={errors.nama_lengkap} className="lg:col-span-2">
            <Input id="nama_lengkap" value={values.nama_lengkap} onChange={(e) => setField("nama_lengkap", e.target.value)} invalid={Boolean(errors.nama_lengkap)} />
          </Field>
          <Field label="Jenis kelamin" required htmlFor="jenis_kelamin" error={errors.jenis_kelamin}>
            <Select id="jenis_kelamin" value={values.jenis_kelamin} onChange={(e) => setField("jenis_kelamin", e.target.value)} placeholder="Pilih" options={GENDER_OPTIONS} invalid={Boolean(errors.jenis_kelamin)} />
          </Field>
          <Field label="Tempat lahir" required={required} htmlFor="tempat_lahir" error={errors.tempat_lahir} className="lg:col-span-2">
            <Input id="tempat_lahir" value={values.tempat_lahir} onChange={(e) => setField("tempat_lahir", e.target.value)} invalid={Boolean(errors.tempat_lahir)} />
          </Field>
          <Field label="Tanggal lahir" required={required} htmlFor="tanggal_lahir" error={errors.tanggal_lahir}>
            <Input id="tanggal_lahir" type="date" value={values.tanggal_lahir} onChange={(e) => setField("tanggal_lahir", e.target.value)} invalid={Boolean(errors.tanggal_lahir)} />
          </Field>
          <Field label="Agama" htmlFor="agama" error={errors.agama}>
            <Select id="agama" value={values.agama} onChange={(e) => setField("agama", e.target.value)} placeholder="Pilih agama" options={options.data?.religions ?? []} invalid={Boolean(errors.agama)} />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title="Pendidikan dan bidang" />
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Strata" required={required} htmlFor="strata" error={errors.strata}>
            <Select id="strata" value={values.strata} onChange={(e) => setField("strata", e.target.value)} placeholder="Pilih strata" options={options.data?.strata ?? []} invalid={Boolean(errors.strata)} />
          </Field>
          <Field label="Jurusan" htmlFor="jurusan">
            <Input id="jurusan" value={values.jurusan} onChange={(e) => setField("jurusan", e.target.value)} />
          </Field>
          <Field label="Universitas" htmlFor="universitas">
            <Input id="universitas" value={values.universitas} onChange={(e) => setField("universitas", e.target.value)} />
          </Field>
          <Field label="Bidang saat ini" htmlFor="current_field">
            <Select id="current_field" value={values.current_field} onChange={(e) => setField("current_field", e.target.value)} placeholder="Pilih bidang" options={fieldOptions} />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Kontak"
          description="Hanya tampil di halaman detail CKP, tidak di daftar."
          action={<Badge tone="amber">Data sensitif</Badge>}
        />
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="NIK (KTP)" htmlFor="nik" error={errors.nik}>
            <Input id="nik" inputMode="numeric" maxLength={16} value={values.nik} onChange={(e) => setField("nik", e.target.value)} invalid={Boolean(errors.nik)} />
          </Field>
          <Field label="Nomor HP" htmlFor="phone" error={errors.phone} hint="Disimpan dalam format 08…">
            <Input id="phone" type="tel" value={values.phone} onChange={(e) => setField("phone", e.target.value)} invalid={Boolean(errors.phone)} />
          </Field>
          <Field label="Alamat KTP" required={required} htmlFor="ktp_address" error={errors.ktp_address}>
            <Textarea id="ktp_address" rows={3} value={values.ktp_address} onChange={(e) => setField("ktp_address", e.target.value)} invalid={Boolean(errors.ktp_address)} />
          </Field>
          <Field label="Alamat domisili" required={required} htmlFor="domicile_address" error={errors.domicile_address}>
            <Textarea id="domicile_address" rows={3} value={values.domicile_address} onChange={(e) => setField("domicile_address", e.target.value)} invalid={Boolean(errors.domicile_address)} />
          </Field>
        </div>
      </Card>

      <Alert tone="info">
        {isEdit
          ? "Lokasi tiap tahap (Field Learning sampai pengangkatan) tidak berubah di sini. Ubah lewat tombol Ubah lokasi di halaman detail."
          : "Progress onboarding (lokasi Field Learning sampai pengangkatan) belum diisi di sini. Setelah CKP tersimpan, isi lokasinya bertahap lewat tombol Ubah lokasi di halaman detail."}
      </Alert>
    </FormPageLayout>
  );
}
