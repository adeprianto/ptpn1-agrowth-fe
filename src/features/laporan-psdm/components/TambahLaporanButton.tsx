"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, FilePlus } from "lucide-react";
import {
  Button,
  Field,
  Modal,
  ModalActions,
  SearchableSelect,
  StaticValue,
} from "@/components/ui";
import { searchProgramLaporanOptions } from "@/features/program-pelatihan/api/pelatihan";
import type { LaporanSection } from "../model/section";

/**
 * Tombol "Tambah Laporan" di halaman financing PSDM Hub. Program dipilih dari
 * semua program aktif (bukan hanya yang sudah punya laporan di halaman ini),
 * lalu form laporan dibuka dengan financing halaman ini.
 */
export function TambahLaporanButton({ section }: { section: LaporanSection }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [programId, setProgramId] = useState("");

  const close = () => {
    setOpen(false);
    setProgramId("");
  };

  return (
    <>
      <Button size="lg" icon={FilePlus} onClick={() => setOpen(true)}>
        Tambah Laporan
      </Button>

      <Modal
        open={open}
        onClose={close}
        size="md"
        title="Tambah Laporan"
        description="Pilih program pembelajaran yang akan dilaporkan. Program yang sama boleh dilaporkan di beberapa halaman financing."
        footer={
          <ModalActions>
            <Button variant="ghost" onClick={close}>
              Batal
            </Button>
            <Button
              icon={ArrowRight}
              disabled={!programId}
              onClick={() => router.push(`${section.basePath}/pelatihan/${programId}/create`)}
            >
              Lanjut ke Form
            </Button>
          </ModalActions>
        }
      >
        <div className="space-y-4">
          <Field label="Financing">
            <StaticValue>{section.title}</StaticValue>
          </Field>
          <Field label="Program Pembelajaran" required>
            <SearchableSelect
              value={programId}
              loadOptions={searchProgramLaporanOptions}
              placeholder="Pilih program..."
              searchPlaceholder="Cari kode atau nama program..."
              emptyMessage="Program aktif tidak ditemukan"
              onChange={(value) => setProgramId(value)}
            />
          </Field>
        </div>
      </Modal>
    </>
  );
}
