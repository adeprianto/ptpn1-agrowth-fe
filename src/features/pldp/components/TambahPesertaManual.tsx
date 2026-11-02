"use client";

import { useState, type KeyboardEvent } from "react";
import { Info, UserPlus } from "lucide-react";
import { Alert, Button, Field, Input, Select } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getEmployeeList } from "@/features/pegawai/api/pegawai";
import { getEntityOptions } from "@/features/peserta-belum-terdaftar/api/peserta";
import { LEVEL_BOD_OPTIONS } from "@/features/peserta-belum-terdaftar/model/peserta";
import { participantBelumTerdaftar, participantFromEmployee, type PesertaPldp } from "../model/pldp";

interface TambahPesertaManualProps {
  /** No SAP yang sudah ada di daftar peserta, supaya tidak digandakan */
  nikTerpilih: ReadonlySet<string>;
  onAdd: (peserta: PesertaPldp) => void;
  disabled?: boolean;
}

interface Isian {
  sap: string;
  nama: string;
  entityId: string;
  jabatan: string;
  levelBod: string;
}

const KOSONG: Isian = { sap: "", nama: "", entityId: "", jabatan: "", levelBod: "" };

/**
 * Tab "Isi Manual" di form angkatan: tambah satu peserta lewat no SAP. Kalau
 * no SAP-nya ada di data karyawan, peserta ditambahkan sebagai karyawan itu;
 * kalau tidak, sebagai peserta belum terdaftar dengan isian di bawah.
 */
export function TambahPesertaManual({ nikTerpilih, onAdd, disabled = false }: TambahPesertaManualProps) {
  const entityOptions = useAsyncData(getEntityOptions);
  const [isian, setIsian] = useState<Isian>(KOSONG);
  const [errors, setErrors] = useState<Partial<Record<keyof Isian, string>>>({});
  const [checking, setChecking] = useState(false);
  const [pesan, setPesan] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  function set(field: keyof Isian, value: string) {
    setIsian((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  // Enter di salah satu isian = tambahkan, tanpa ikut mengirim form angkatan
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
      event.preventDefault();
      void handleAdd();
    }
  }

  async function handleAdd() {
    setPesan(null);

    const sap = isian.sap.trim();
    if (!sap) {
      setErrors({ sap: "No SAP wajib diisi." });
      return;
    }
    if (nikTerpilih.has(sap)) {
      setErrors({ sap: "No SAP ini sudah ada di daftar peserta." });
      return;
    }

    setChecking(true);
    try {
      const { rows } = await getEmployeeList({ niks: [sap], perPage: 1 });
      const pegawai = rows.find((row) => row.nik === sap);

      if (pegawai) {
        onAdd(participantFromEmployee(pegawai));
        setPesan({
          tone: "success",
          text: `No SAP ${sap} ada di data karyawan, ditambahkan sebagai ${pegawai.nama}.`,
        });
        setIsian(KOSONG);
        return;
      }

      const nama = isian.nama.trim();
      if (!nama) {
        setErrors({ nama: "No SAP ini belum ada di data karyawan, jadi nama wajib diisi." });
        return;
      }

      const entity = entityOptions.data?.find((option) => String(option.value) === isian.entityId);
      onAdd(
        participantBelumTerdaftar(
          sap,
          {
            nama,
            jabatan: isian.jabatan.trim() || null,
            levelBod: isian.levelBod || null,
            entityId: isian.entityId ? Number(isian.entityId) : null,
          },
          entity?.label ?? null,
        ),
      );
      setPesan({ tone: "success", text: `${nama} ditambahkan sebagai peserta belum terdaftar.` });
      setIsian(KOSONG);
    } catch (error) {
      setPesan({ tone: "error", text: `Gagal memeriksa No SAP: ${(error as Error).message}` });
    } finally {
      setChecking(false);
    }
  }

  const busy = disabled || checking;

  return (
    <div className="space-y-4" onKeyDown={handleKeyDown}>
      <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
        <p>
          Untuk peserta yang <b>tidak ada di data karyawan</b>. Kalau No SAP-nya ternyata ada di data
          karyawan, peserta otomatis ditambahkan sebagai karyawan itu. Level BOD, Regional, dan
          Jabatan boleh dikosongkan lalu dilengkapi di halaman Peserta Belum Terdaftar.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="No SAP" required htmlFor="manual-sap" error={errors.sap}>
          <Input
            id="manual-sap"
            value={isian.sap}
            onChange={(event) => set("sap", event.target.value)}
            invalid={Boolean(errors.sap)}
            disabled={busy}
          />
        </Field>
        <Field label="Nama" htmlFor="manual-nama" error={errors.nama} className="lg:col-span-2">
          <Input
            id="manual-nama"
            value={isian.nama}
            onChange={(event) => set("nama", event.target.value)}
            invalid={Boolean(errors.nama)}
            disabled={busy}
          />
        </Field>
        <Field label="Regional" htmlFor="manual-regional">
          <Select
            id="manual-regional"
            value={isian.entityId}
            onChange={(event) => set("entityId", event.target.value)}
            placeholder="Pilih regional"
            options={entityOptions.data ?? []}
            disabled={busy}
          />
        </Field>
        <Field label="Jabatan" htmlFor="manual-jabatan">
          <Input
            id="manual-jabatan"
            value={isian.jabatan}
            onChange={(event) => set("jabatan", event.target.value)}
            disabled={busy}
          />
        </Field>
        <Field label="Level BOD" htmlFor="manual-level">
          <Select
            id="manual-level"
            value={isian.levelBod}
            onChange={(event) => set("levelBod", event.target.value)}
            placeholder="Pilih level"
            options={LEVEL_BOD_OPTIONS}
            disabled={busy}
          />
        </Field>
      </div>

      <div className="flex justify-end">
        <Button variant="outline" icon={UserPlus} loading={checking} disabled={disabled} onClick={handleAdd}>
          Tambahkan ke Daftar
        </Button>
      </div>

      {pesan && (
        <Alert tone={pesan.tone} onDismiss={() => setPesan(null)}>
          {pesan.text}
        </Alert>
      )}
    </div>
  );
}
