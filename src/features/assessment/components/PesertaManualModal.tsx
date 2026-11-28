"use client";

import { Modal } from "@/components/ui";
import type { BarisPeserta } from "../model/assessment";
import { PesertaManualForm } from "./PesertaManualForm";

interface PesertaManualModalProps {
  /** Peserta belum terdaftar yang diubah */
  baris: BarisPeserta;
  /** Seluruh baris di daftar, untuk mencegah NIK SAP / karyawan kembar */
  semuaBaris: BarisPeserta[];
  onClose: () => void;
  /** Hasil ubahan; `pesan` muncul sebagai toast */
  onSave: (baris: BarisPeserta, pesan: string) => void;
}

/** Ubah data peserta yang belum ada di data karyawan (dari tombol pensil di tabel peserta). */
export function PesertaManualModal({ baris, semuaBaris, onClose, onSave }: PesertaManualModalProps) {
  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Ubah Peserta Belum Terdaftar"
      description="Untuk peserta yang belum ada di data karyawan"
    >
      <PesertaManualForm
        baris={baris}
        semuaBaris={semuaBaris}
        onSave={onSave}
        onCancel={onClose}
        idPrefix="ubah-manual"
      />
    </Modal>
  );
}
