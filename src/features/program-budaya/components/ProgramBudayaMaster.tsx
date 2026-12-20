"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FolderOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  Field,
  Select,
  TruncatedText,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAuth } from "@/hooks/useAuth";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { formatNumber } from "@/lib/format";
import { deleteProgram, getProgramBudayaList } from "../api/budaya";
import {
  daftarTahunProgram,
  KELOMPOK_PROGRAM,
  tahunAwal,
  tampilanProgram,
  type KelompokProgram,
  type ProgramBudaya,
  breadcrumbProgramBudaya,
  DAFTAR_PROGRAM_PATH,
} from "../model/budaya";
import { ProgramBudayaModal } from "./ProgramBudayaModal";
import { canManageHeadOffice } from "@/types/auth";

type ModalState =
  | { open: false }
  | { open: true; program: ProgramBudaya | null; kelompok?: KelompokProgram };

/**
 * Master program budaya (khusus Head Office). Nama program berganti tiap
 * tahun, tetapi selalu masuk salah satu dari tiga kelompok: Utama,
 * Well-being, atau Participatory. Setelah programnya ada, aktivitas dibuat
 * di halaman program itu dan tiap regional mengisi laporannya.
 */
export function ProgramBudayaMaster() {
  const { user } = useAuth();
  const programs = useAsyncData(getProgramBudayaList);
  const [tahunDipilih, setTahunDipilih] = useState<number | null>(null);
  const [modal, setModal] = useState<ModalState>({ open: false });

  // Selama diambil ulang (setelah simpan / hapus) daftar lama tetap tampil,
  // supaya halaman tidak berkedip kembali ke "Memuat...".
  const [tersimpan, setTersimpan] = useState<ProgramBudaya[] | null>(null);
  if (programs.data && programs.data !== tersimpan) setTersimpan(programs.data);
  const daftarProgram = programs.data ?? tersimpan;

  const tahunTersedia = useMemo(
    () => daftarTahunProgram(daftarProgram ?? []),
    [daftarProgram],
  );
  const tahun = tahunDipilih ?? tahunAwal(tahunTersedia);

  // tahun berjalan dan tahun yang sedang dipilih selalu bisa dipilih, walau belum ada programnya
  const opsiTahun = useMemo(() => {
    const semua = new Set([...tahunTersedia, new Date().getFullYear(), tahun]);
    return [...semua]
      .sort((a, b) => b - a)
      .map((value) => ({ value: String(value), label: String(value) }));
  }, [tahunTersedia, tahun]);

  const programTahunIni =
    daftarProgram?.filter((program) => program.tahun === tahun) ?? [];

  const hapus = useDeleteConfirm<ProgramBudaya>({
    onDelete: (row) => deleteProgram(row.id),
    onSuccess: programs.refresh,
    successMessage: (row) => `Program "${row.nama}" berhasil dihapus`,
    errorMessage: () => "Program gagal dihapus",
  });

  if (!canManageHeadOffice(user)) {
    return (
      <div className="space-y-5">
        <Breadcrumb
          items={[
            ...breadcrumbProgramBudaya(canManageHeadOffice(user)),
            { label: "Master Program" },
          ]}
        />
        <Alert tone="warning" title="Khusus Head Office">
          Master program budaya hanya dapat dikelola akun Head Office.{" "}
          <ButtonLink href={DAFTAR_PROGRAM_PATH} variant="ghost" size="sm">
            Kembali ke Program Budaya
          </ButtonLink>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          ...breadcrumbProgramBudaya(canManageHeadOffice(user)),
          { label: "Master Program" },
        ]}
      />

      <PageHeader
        title="Master Program Budaya"
        description="Daftarkan nama program tiap tahun ke kelompoknya. Aktivitas dan laporan regional diisi setelah programnya ada."
        action={
          <Button
            size="lg"
            icon={Plus}
            onClick={() => setModal({ open: true, program: null })}
          >
            Tambah Program
          </Button>
        }
      />

      <Field label="Tahun" htmlFor="master-tahun" className="max-w-40">
        <Select
          id="master-tahun"
          value={String(tahun)}
          options={opsiTahun}
          onChange={(event) => setTahunDipilih(Number(event.target.value))}
        />
      </Field>

      {programs.error && (
        <Alert tone="error">
          Gagal memuat program budaya: {programs.error}
        </Alert>
      )}

      {!daftarProgram && !programs.error && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 sm:p-10">
          Memuat program budaya...
        </div>
      )}

      {daftarProgram && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {KELOMPOK_PROGRAM.map((kelompok) => {
            const daftar = programTahunIni.filter(
              (program) => program.kelompok === kelompok.value,
            );

            return (
              <Card
                key={kelompok.value}
                padding="none"
                className="flex flex-col"
              >
                <CardHeader
                  className="border-b border-slate-100 p-4 sm:p-5"
                  title={kelompok.label}
                  description={`${formatNumber(daftar.length)} program di ${tahun}`}
                  action={
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Plus}
                      aria-label={`Tambah program ${kelompok.short}`}
                      onClick={() =>
                        setModal({
                          open: true,
                          program: null,
                          kelompok: kelompok.value,
                        })
                      }
                    >
                      Tambah
                    </Button>
                  }
                />

                <ul className="divide-y divide-slate-100">
                  {daftar.map((program) => {
                    const tampilan = tampilanProgram(
                      program.nama,
                      program.kelompok,
                    );
                    const Icon = tampilan.icon;
                    const punyaKegiatan = program.jumlahKegiatan > 0;

                    return (
                      <li
                        key={program.id}
                        className="flex items-center gap-3 px-4 py-3 sm:px-5"
                      >
                        <span
                          className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${tampilan.colorClass}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`${DAFTAR_PROGRAM_PATH}/${program.id}`}
                            className="block text-sm font-medium text-slate-800 hover:text-primary-700 hover:underline"
                          >
                            <TruncatedText className="block">{program.nama}</TruncatedText>
                          </Link>
                          <p className="text-xs text-slate-500">
                            {formatNumber(program.jumlahKegiatan)} aktivitas
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Ubah ${program.nama}`}
                          onClick={() => setModal({ open: true, program })}
                          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus ${program.nama}`}
                          title={
                            punyaKegiatan
                              ? "Program yang sudah punya aktivitas tidak bisa dihapus"
                              : undefined
                          }
                          disabled={punyaKegiatan}
                          onClick={() => hapus.ask(program)}
                          className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    );
                  })}
                  {daftar.length === 0 && (
                    <li className="flex flex-col items-center gap-2 px-4 py-8 text-center text-sm text-slate-500">
                      <FolderOpen className="h-6 w-6 text-slate-300" />
                      Belum ada program {kelompok.short} di {tahun}.
                    </li>
                  )}
                </ul>
              </Card>
            );
          })}
        </div>
      )}

      {/* dipasang hanya saat terbuka supaya isiannya selalu mulai dari awal */}
      {modal.open && (
        <ProgramBudayaModal
          open
          program={modal.program}
          tahunAwal={tahun}
          kelompokAwal={modal.kelompok}
          onClose={() => setModal({ open: false })}
          onSaved={(saved) => {
            setModal({ open: false });
            // langsung tampilkan tahun program yang baru disimpan
            setTahunDipilih(saved.tahun);
            programs.refresh();
          }}
        />
      )}

      <ConfirmDialog
        open={hapus.target !== null}
        title={`Hapus program "${hapus.target?.nama}"?`}
        description="Program ini belum punya aktivitas, jadi bisa dihapus dari master."
        confirmLabel="Hapus"
        variant="danger"
        loading={hapus.deleting}
        onConfirm={hapus.confirm}
        onCancel={hapus.cancel}
      />
    </div>
  );
}
