/**
 * Form tambah pegawai manual (POST /employees). Dipakai juga untuk
 * mendaftarkan peserta belum terdaftar: isiannya diisi dari data peserta, dan
 * setelah tersimpan laporan / angkatan PLDP / assessment-nya pindah ke pegawai baru.
 */
import type { SelectOption } from "@/components/ui";
import type { PesertaBelumTerdaftar } from "@/features/peserta-belum-terdaftar/model/peserta";
import type { EntityType } from "@/types/api/entity";
import type { EmployeeFormOptions, EmployeePayload } from "@/types/api/employee";

export type LevelPenempatan = "HO" | "Regional" | "Unit";

export interface EntityPilihan {
  id: string;
  type: EntityType;
  nama: string;
  /** Untuk unit: regional induknya */
  indukId: string | null;
  operasional: SelectOption[];
}

export interface PegawaiFormPilihan {
  entities: EntityPilihan[];
  status: SelectOption[];
  statusKso: SelectOption[];
  employeeGroup: SelectOption[];
  employeeSubgroup: SelectOption[];
  personGrade: SelectOption[];
  golonganPhdp: SelectOption[];
  pendidikan: SelectOption[];
}

export interface PenempatanJabatanValue {
  levelPenempatan: LevelPenempatan;
  regionalId: string;
  unitId: string;
  entityOperationalId: string;
  jabatanId: string;
  /** Label jabatan terpilih, supaya tetap tampil sebelum hasil pencarian dimuat */
  jabatanLabel: string;
}

export interface PegawaiFormValues extends PenempatanJabatanValue {
  nama: string;
  nik: string;
  jenisKelamin: string;
  tempatLahir: string;
  tanggalLahir: string;
  pendidikan: string;
  jurusan: string;
  status: string;
  tanggalMasuk: string;
  statusKso: string;
  employeeGroup: string;
  employeeSubgroup: string;
  personGrade: string;
  golonganPhdp: string;
}

export const JENIS_KELAMIN_OPTIONS: SelectOption[] = [
  { value: "L", label: "Laki-laki" },
  { value: "P", label: "Perempuan" },
];

export const emptyPegawaiForm: PegawaiFormValues = {
  nama: "",
  nik: "",
  jenisKelamin: "",
  tempatLahir: "",
  tanggalLahir: "",
  pendidikan: "",
  jurusan: "",
  levelPenempatan: "HO",
  regionalId: "",
  unitId: "",
  entityOperationalId: "",
  jabatanId: "",
  jabatanLabel: "",
  status: "",
  tanggalMasuk: "",
  statusKso: "",
  employeeGroup: "",
  employeeSubgroup: "",
  personGrade: "",
  golonganPhdp: "",
};

const toOptions = (values: string[]): SelectOption[] => values.map((value) => ({ value, label: value }));

export function toPegawaiFormPilihan(data: EmployeeFormOptions): PegawaiFormPilihan {
  return {
    entities: data.entities.map((entity) => ({
      id: String(entity.id),
      type: entity.type,
      nama: entity.name,
      indukId: entity.parent ? String(entity.parent.id) : null,
      operasional: entity.operationals.map((op) => ({ value: String(op.id), label: op.label })),
    })),
    status: toOptions(data.choices.status),
    statusKso: toOptions(data.choices.kso_non_kso),
    employeeGroup: toOptions(data.choices.employee_group),
    employeeSubgroup: toOptions(data.choices.employee_subgroup),
    personGrade: toOptions(data.choices.person_grade),
    golonganPhdp: toOptions(data.choices.golongan_phdp),
    pendidikan: toOptions(data.choices.pendidikan),
  };
}

/** Entity HO yang terlihat akun ini (akun regional tidak punya). */
export function headOfficeOf(pilihan: PegawaiFormPilihan): EntityPilihan | undefined {
  return pilihan.entities.find((entity) => entity.type === "HEAD_OFFICE");
}

/** Level penempatan yang bisa dipilih akun ini. */
export function levelTersedia(pilihan: PegawaiFormPilihan): LevelPenempatan[] {
  const types = new Set(pilihan.entities.map((entity) => entity.type));
  return [
    types.has("HEAD_OFFICE") ? "HO" : null,
    types.has("REGIONAL") ? "Regional" : null,
    types.has("UNIT") ? "Unit" : null,
  ].filter((level): level is LevelPenempatan => level !== null);
}

/** Entity akhir yang dipilih lewat level + regional + unit. */
export function resolveEntityId(value: PenempatanJabatanValue, pilihan: PegawaiFormPilihan): string {
  if (value.levelPenempatan === "HO") return headOfficeOf(pilihan)?.id ?? "";
  if (value.levelPenempatan === "Regional") return value.regionalId;
  return value.unitId;
}

/** Isian penempatan dari satu entity, mis. entity peserta belum terdaftar. */
export function penempatanDariEntity(
  entityId: string | null,
  pilihan: PegawaiFormPilihan,
): Pick<PenempatanJabatanValue, "levelPenempatan" | "regionalId" | "unitId" | "entityOperationalId"> {
  const entity = pilihan.entities.find((row) => row.id === entityId);
  const fallback = levelTersedia(pilihan)[0] ?? "HO";
  const operasional = entity?.operasional.length === 1 ? entity.operasional[0].value : "";

  switch (entity?.type) {
    case "HEAD_OFFICE":
      return { levelPenempatan: "HO", regionalId: "", unitId: "", entityOperationalId: operasional };
    case "REGIONAL":
      return { levelPenempatan: "Regional", regionalId: entity.id, unitId: "", entityOperationalId: operasional };
    case "UNIT":
      return { levelPenempatan: "Unit", regionalId: entity.indukId ?? "", unitId: entity.id, entityOperationalId: operasional };
    default:
      return { levelPenempatan: fallback, regionalId: "", unitId: "", entityOperationalId: "" };
  }
}

/** Isian awal: kosong, atau dari peserta belum terdaftar yang didaftarkan. */
export function toPegawaiFormValues(
  pilihan: PegawaiFormPilihan,
  peserta: PesertaBelumTerdaftar | null,
  jabatan: SelectOption | null,
): PegawaiFormValues {
  const base = { ...emptyPegawaiForm, ...penempatanDariEntity(peserta?.entityId ?? null, pilihan) };
  if (!peserta) return base;

  return {
    ...base,
    nama: peserta.nama ?? "",
    jenisKelamin: peserta.jenisKelamin ?? "",
    // NIK pegawai = no SAP peserta; yang bukan angka dibiarkan supaya kelihatan perlu dirapikan
    nik: peserta.sap ?? "",
    jabatanId: jabatan?.value ?? "",
    jabatanLabel: jabatan?.label ?? "",
  };
}

const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

export function toEmployeePayload(
  values: PegawaiFormValues,
  pilihan: PegawaiFormPilihan,
  pesertaId: string | null,
): EmployeePayload {
  const entityId = resolveEntityId(values, pilihan);

  return {
    nik: values.nik.trim(),
    name: values.nama.trim(),
    jenis_kelamin: values.jenisKelamin === "L" || values.jenisKelamin === "P" ? values.jenisKelamin : null,
    tempat_lahir: orNull(values.tempatLahir),
    tanggal_lahir: orNull(values.tanggalLahir),
    pendidikan: orNull(values.pendidikan),
    jurusan: orNull(values.jurusan),
    entity_id: Number(entityId),
    entity_operational_id: values.entityOperationalId ? Number(values.entityOperationalId) : null,
    position_title_id: Number(values.jabatanId),
    status: orNull(values.status),
    tanggal_acuan_masa_kerja: orNull(values.tanggalMasuk),
    kso_non_kso: orNull(values.statusKso),
    employee_group: orNull(values.employeeGroup),
    employee_subgroup: orNull(values.employeeSubgroup),
    person_grade: orNull(values.personGrade),
    golongan_phdp: orNull(values.golonganPhdp),
    unregistered_participant_id: pesertaId ? Number(pesertaId) : null,
  };
}
