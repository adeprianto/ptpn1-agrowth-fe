"use client";

import { useState } from "react";
import { CalendarClock, Pencil, Undo2 } from "lucide-react";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  Skeleton,
  useToast,
} from "@/components/ui";
import { formatDate } from "@/lib/format";
import type {
  RkapBudgetExtension,
  RkapBudgetPeriod,
} from "@/types/api/rkap-budget";
import { hapusPerpanjangan } from "../api/anggaranApi";
import { STATUS_PERIODE, formatWaktu } from "../model/anggaran";
import { PeriodeModal } from "./PeriodeModal";
import { PerpanjanganModal } from "./PerpanjanganModal";

interface PeriodePengisianCardProps {
  tahun: number;
  /** null selama memuat */
  periode: RkapBudgetPeriod | null;
  error?: string | null;
  /** Dipanggil setelah periode / perpanjangan berubah, supaya halaman memuat ulang */
  onChanged: () => void;
}

/**
 * Kartu admin (Head Office) di Konsolidasi: periode pengisian satu tahun
 * anggaran untuk semua Regional, beserta daftar perpanjangan per entity yang
 * bisa diubah atau dicabut. Membuka ulang regional baru lewat baris tabel.
 */
export function PeriodePengisianCard({
  tahun,
  periode,
  error,
  onChanged,
}: PeriodePengisianCardProps) {
  const toast = useToast();
  const [aturPeriode, setAturPeriode] = useState(false);
  const [diubah, setDiubah] = useState<RkapBudgetExtension | null>(null);
  const [dicabut, setDicabut] = useState<RkapBudgetExtension | null>(null);
  const [mencabut, setMencabut] = useState(false);

  const status = periode ? STATUS_PERIODE[periode.status] : null;

  function selesai() {
    setAturPeriode(false);
    setDiubah(null);
    onChanged();
  }

  async function cabut() {
    if (!dicabut) return;
    setMencabut(true);

    try {
      await hapusPerpanjangan(tahun, dicabut.entity.id);
      toast.success(`Perpanjangan ${dicabut.entity.name} dicabut`);
      setDicabut(null);
      onChanged();
    } catch (caught) {
      toast.error("Gagal mencabut perpanjangan", (caught as Error).message);
    } finally {
      setMencabut(false);
    }
  }

  return (
    <Card padding="roomy">
      <CardHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            Periode Pengisian {tahun}
            {status && <Badge tone={status.tone}>{status.label}</Badge>}
          </span>
        }
        description="Regional hanya bisa mengubah anggaran di dalam periode ini atau perpanjangannya. Head Office tidak terikat periode."
        action={
          <Button
            variant="outline"
            size="sm"
            icon={CalendarClock}
            disabled={!periode}
            onClick={() => setAturPeriode(true)}
          >
            Atur periode
          </Button>
        }
      />

      <div className="mt-4">
        {error && (
          <Alert tone="error">Gagal memuat periode pengisian: {error}</Alert>
        )}
        {!periode && !error && <Skeleton className="h-24 rounded-xl" />}

        {periode && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700">
              {periode.opens_on && periode.closes_on ? (
                <>
                  <span className="font-medium text-slate-900">
                    {formatDate(periode.opens_on)} s/d{" "}
                    {formatDate(periode.closes_on)}
                  </span>
                  {periode.updated_by && (
                    <span className="text-slate-500">
                      {" "}
                      · diatur oleh {periode.updated_by}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-slate-500">
                  Periode {tahun} belum diatur. Regional belum bisa mengisi
                  anggarannya.
                </span>
              )}
            </p>

            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">
                Perpanjangan per entity
              </p>
              {periode.extensions.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 px-4 py-3 text-sm text-slate-500">
                  Belum ada regional yang dibuka ulang. Gunakan tombol
                  &quot;Buka ulang&quot; di tabel per entity.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {periode.extensions.map((item) => (
                    <li
                      key={item.entity.id}
                      className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 text-sm">
                        <p className="flex flex-wrap items-center gap-2 font-medium text-slate-900">
                          {item.entity.name}
                          {item.active ? (
                            <Badge tone="blue">Aktif</Badge>
                          ) : (
                            <Badge tone="slate">Sudah lewat</Badge>
                          )}
                          <span className="font-normal text-slate-600">
                            s/d {formatDate(item.until, "short")}
                          </span>
                        </p>
                        <p className="mt-0.5 text-slate-700">{item.reason}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Oleh {item.created_by ?? "-"} ·{" "}
                          {formatWaktu(item.created_at)}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Pencil}
                          onClick={() => setDiubah(item)}
                        >
                          Ubah
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={Undo2}
                          onClick={() => setDicabut(item)}
                        >
                          Cabut
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {periode && (
        <PeriodeModal
          open={aturPeriode}
          periode={periode}
          onClose={() => setAturPeriode(false)}
          onSaved={selesai}
        />
      )}
      <PerpanjanganModal
        tahun={tahun}
        entity={diubah?.entity ?? null}
        perpanjangan={diubah}
        onClose={() => setDiubah(null)}
        onSaved={selesai}
      />

      <ConfirmDialog
        open={dicabut !== null}
        title={`Cabut perpanjangan ${dicabut?.entity.name ?? ""}?`}
        description={`${dicabut?.entity.name ?? "Regional"} tidak bisa lagi mengubah anggaran ${tahun} kecuali periode pengisian masih dibuka.`}
        confirmLabel="Cabut"
        cancelLabel="Batal"
        variant="danger"
        loading={mencabut}
        onConfirm={cabut}
        onCancel={() => setDicabut(null)}
      />
    </Card>
  );
}
