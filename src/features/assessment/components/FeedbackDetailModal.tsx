"use client";

import { useMemo, type ReactNode } from "react";
import { Pencil } from "lucide-react";
import {
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  rowNumberColumn,
} from "@/components/shared/data-table";
import { Button, Modal, ModalActions } from "@/components/ui";
import { formatDate, formatNumber, formatRupiah, orDash } from "@/lib/format";
import { BelumTerdaftarBadge } from "./PesertaBadge";
import type { FeedbackAssessment, KegiatanAssessmentDetail, PesertaAssessment } from "../model/assessment";

type BarisFeedback = PesertaAssessment & { biayaFeedback: number };

const col = createDataTableColumnHelper<BarisFeedback>();

const config = defineTableConfig<BarisFeedback>({
  getRowId: (row) => row.id,
  density: "compact",
  emptyMessage: "Tidak ada peserta di feedback ini.",
  columns: col.columns([
    rowNumberColumn<BarisFeedback>(1),
    col.accessor((row) => row.nama, {
      id: "nama",
      header: "Peserta",
      meta: { search: { placeholder: "Cari nama..." }, width: "min-w-56" },
      cell: ({ row }) => (
        <>
          <p className="font-medium text-slate-800">{row.original.nama}</p>
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span className="font-mono">{row.original.nik ?? "Tanpa NIK SAP"}</span>
            {!row.original.pegawaiId && <BelumTerdaftarBadge />}
          </p>
        </>
      ),
    }),
    col.accessor((row) => row.entityNama ?? "", {
      id: "entity",
      header: "Entity",
      meta: { width: "min-w-40", cellClassName: "text-slate-700" },
      cell: ({ row }) => orDash(row.original.entityNama),
    }),
    col.accessor((row) => row.biayaFeedback, {
      id: "biaya",
      header: "Biaya Feedback",
      meta: { align: "right", nowrap: true, cellClassName: "font-medium text-slate-800 tabular-nums" },
      cell: ({ getValue }) => formatRupiah(getValue()),
    }),
  ]),
});

function Ringkasan({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-semibold tabular-nums text-slate-900">{children}</dd>
    </div>
  );
}

interface FeedbackDetailModalProps {
  kegiatan: KegiatanAssessmentDetail;
  feedback: FeedbackAssessment;
  onClose: () => void;
  onEdit: () => void;
}

/** Detail satu feedback (hanya-baca): tanggal, catatan, total, dan peserta penerimanya. */
export function FeedbackDetailModal({ kegiatan, feedback, onClose, onEdit }: FeedbackDetailModalProps) {
  const baris = useMemo(() => {
    const biaya = new Map(feedback.peserta.map((item) => [item.pesertaId, item.biaya]));
    return kegiatan.peserta
      .filter((peserta) => biaya.has(peserta.id))
      .map((peserta) => ({ ...peserta, biayaFeedback: biaya.get(peserta.id) ?? 0 }));
  }, [kegiatan.peserta, feedback.peserta]);

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={`Feedback ${formatDate(feedback.tanggal)}`}
      description={kegiatan.nama}
      footer={
        <ModalActions>
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          <Button icon={Pencil} onClick={onEdit}>
            Ubah Feedback
          </Button>
        </ModalActions>
      }
    >
      <div className="space-y-5">
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
          <Ringkasan label="Tanggal Feedback">{formatDate(feedback.tanggal)}</Ringkasan>
          <Ringkasan label="Peserta">{formatNumber(feedback.jumlahPeserta)} orang</Ringkasan>
          <Ringkasan label="Total Biaya Feedback">{formatRupiah(feedback.totalBiaya)}</Ringkasan>
        </dl>

        <div>
          <p className="text-sm font-medium text-slate-700">Catatan</p>
          <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{orDash(feedback.catatan)}</p>
        </div>

        <DataTable config={config} data={baris} />
      </div>
    </Modal>
  );
}
