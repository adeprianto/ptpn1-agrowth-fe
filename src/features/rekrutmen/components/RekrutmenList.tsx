"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarOff,
  FolderKanban,
  Plus,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { KhususHeadOffice } from "@/components/shared/KhususHeadOffice";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import { useServerDataTable } from "@/components/shared/data-table";
import {
  Alert,
  Button,
  Card,
  CardHeader,
  Field,
  Select,
  Skeleton,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { formatNumber, formatRupiah } from "@/lib/format";
import { BiayaBulananChart } from "./BiayaBulananChart";
import { PesertaKategoriChart } from "./PesertaKategoriChart";
import { ProgramFormModal } from "./ProgramFormModal";
import { ProgramTable } from "./ProgramTable";
import {
  deleteProgram,
  getProgramList,
  getRingkasan,
  getTahunTersedia,
} from "../api/rekrutmen";
import {
  formatPersen,
  REKRUTMEN_PATH,
  type ProgramRekrutmen,
} from "../model/rekrutmen";

const TAHUN_INI = new Date().getFullYear();

/**
 * Halaman utama Rekrutmen: ringkasan satu tahun, grafik biaya per bulan,
 * lalu tabel program. Tahapan tiap program dikelola di halaman detailnya.
 */
export function RekrutmenList() {
  return (
    <KhususHeadOffice modul="Rekrutmen">
      <RekrutmenListContent />
    </KhususHeadOffice>
  );
}

function RekrutmenListContent() {
  const router = useRouter();
  const [tahun, setTahun] = useState(TAHUN_INI);
  /** null = modal tertutup; `program: null` = tambah baru */
  const [form, setForm] = useState<{ program: ProgramRekrutmen | null } | null>(
    null,
  );

  const tahunData = useAsyncData(getTahunTersedia);
  const ringkasanData = useAsyncData((signal) => getRingkasan(tahun, signal), {
    deps: [tahun],
  });

  const { tableState, rows, total, loading, error, startIndex, refresh } =
    useServerDataTable<ProgramRekrutmen>({
      deps: [tahun],
      defaultSorting: [{ id: "name", desc: false }],
      fetcher: ({ search, sort, direction, page, perPage }, signal) =>
        getProgramList(
          { tahun, search, sort, direction, page, perPage },
          signal,
        ).then((res) => ({
          rows: res.rows,
          total: res.meta?.total ?? res.rows.length,
        })),
    });

  const refreshRingkasan = ringkasanData.refresh;
  const refreshTahun = tahunData.refresh;
  const refreshAll = useCallback(() => {
    refresh();
    refreshRingkasan();
    refreshTahun();
  }, [refresh, refreshRingkasan, refreshTahun]);

  const hapus = useDeleteConfirm<ProgramRekrutmen>({
    onDelete: (row) => deleteProgram(row.id),
    onSuccess: refreshAll,
    successMessage: (row) => `Program "${row.nama}" berhasil dihapus`,
    errorMessage: () => "Program gagal dihapus",
  });

  const ubah = useCallback(
    (row: ProgramRekrutmen) => setForm({ program: row }),
    [],
  );

  // tahun berjalan selalu bisa dipilih walau belum ada programnya
  const tahunOptions = [...new Set([TAHUN_INI, ...(tahunData.data ?? [])])]
    .sort((a, b) => b - a)
    .map((value) => ({ value: String(value), label: String(value) }));

  const ringkasan = ringkasanData.data;
  const adaBiayaBulanan =
    ringkasan?.perBulan.some((row) => row.biaya > 0) ?? false;
  const tampilBiaya =
    ringkasan !== null &&
    (adaBiayaBulanan || ringkasan.tanpaTanggal.tahapan > 0);
  const tampilPeserta = ringkasan !== null && ringkasan.jumlahProgram > 0;
  const tingkatLolos =
    ringkasan && ringkasan.pesertaAwal > 0
      ? (ringkasan.lolosAkhir / ringkasan.pesertaAwal) * 100
      : null;

  return (
    <div className="space-y-4">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Rekrutmen" },
        ]}
      />

      <PageHeader
        title="Rekrutmen"
        description="Program rekrutmen, tahapan seleksinya, jumlah peserta, dan biaya tiap tahapan. Seluruh biaya dibebankan ke Head Office."
        action={
          <Button
            size="lg"
            icon={Plus}
            onClick={() => setForm({ program: null })}
          >
            Tambah Program
          </Button>
        }
      />

      <Field label="Tahun" htmlFor="rekrutmen-tahun" className="max-w-40">
        <Select
          id="rekrutmen-tahun"
          value={String(tahun)}
          options={tahunOptions}
          onChange={(event) => setTahun(Number(event.target.value))}
        />
      </Field>

      {ringkasanData.error && (
        <Alert tone="error">
          Gagal memuat ringkasan: {ringkasanData.error}
        </Alert>
      )}
      {tahunData.error && (
        <Alert tone="error">Gagal memuat daftar tahun: {tahunData.error}</Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryStatCard
          label="Program"
          value={ringkasan ? formatNumber(ringkasan.jumlahProgram) : "-"}
          icon={FolderKanban}
          loading={ringkasanData.loading}
        />
        <SummaryStatCard
          label="Peserta Awal"
          value={
            ringkasan ? `${formatNumber(ringkasan.pesertaAwal)} Orang` : "-"
          }
          icon={Users}
          loading={ringkasanData.loading}
          hint="Peserta tahapan pertama tiap program"
        />
        <SummaryStatCard
          label="Lolos Akhir"
          value={
            ringkasan ? `${formatNumber(ringkasan.lolosAkhir)} Orang` : "-"
          }
          icon={UserCheck}
          loading={ringkasanData.loading}
          hint={
            tingkatLolos !== null
              ? `${formatPersen(tingkatLolos)} dari peserta awal`
              : "Peserta tahapan terakhir"
          }
        />
        <SummaryStatCard
          label="Total Biaya"
          value={ringkasan ? formatRupiah(ringkasan.totalBiaya) : "-"}
          icon={Wallet}
          loading={ringkasanData.loading}
          hint="Jumlah biaya semua tahapan"
        />
      </div>

      {/* ruang grafik dipesan selama memuat supaya tabel di bawahnya tidak terdorong */}
      {ringkasanData.loading && <Skeleton className="h-76 rounded-2xl" />}
      {(tampilBiaya || tampilPeserta) && (
      <div className={`grid grid-cols-1 gap-4 ${tampilBiaya && tampilPeserta ? "xl:grid-cols-2" : ""}`}>
      {tampilBiaya && (
        <Card>
          <CardHeader
            title={`Biaya per Bulan ${tahun}`}
            description="Bulan dihitung dari tanggal mulai tahapan"
          />
          {adaBiayaBulanan && (
            <div className="mt-4">
              <BiayaBulananChart data={ringkasan.perBulan} />
            </div>
          )}
          {ringkasan.tanpaTanggal.tahapan > 0 && (
            <p className="mt-4 flex items-start gap-2 rounded-xl border border-secondary-200 bg-secondary-50 px-3 py-2 text-sm text-secondary-800">
              <CalendarOff
                aria-hidden
                className="mt-0.5 h-4 w-4 shrink-0 text-secondary-600"
              />
              <span>
                <span className="font-medium">
                  {formatRupiah(ringkasan.tanpaTanggal.biaya)}
                </span>{" "}
                dari {formatNumber(ringkasan.tanpaTanggal.tahapan)} tahapan
                belum bertanggal. Biayanya tetap masuk total tahun {tahun},
                tetapi tidak masuk bulan mana pun.
              </span>
            </p>
          )}
        </Card>
      )}
      {tampilPeserta && <PesertaKategoriChart ringkasan={ringkasan} />}
      </div>
      )}

      {error && <Alert tone="error">Gagal memuat data program: {error}</Alert>}

      <ProgramTable
        rows={rows}
        rowCount={total}
        tableState={tableState}
        loading={loading}
        startIndex={startIndex}
        onEdit={ubah}
        onDelete={hapus.ask}
      />

      {form && (
        <ProgramFormModal
          program={form.program}
          tahunAwal={tahun}
          onClose={() => setForm(null)}
          onSaved={(saved) => {
            setForm(null);
            if (form.program) refreshAll();
            // program baru langsung lanjut ke pengisian tahapan
            else router.push(`${REKRUTMEN_PATH}/${saved.id}`);
          }}
        />
      )}

      <ConfirmDialog
        open={hapus.target !== null}
        title={`Hapus program "${hapus.target?.nama}"?`}
        description="Program beserta seluruh tahapan, jumlah peserta, dan biayanya akan dihapus permanen."
        impact={
          hapus.target
            ? [
                {
                  label: "Tahapan",
                  value: formatNumber(hapus.target.jumlahTahapan),
                },
                {
                  label: "Total biaya",
                  value: formatRupiah(hapus.target.totalBiaya),
                },
              ]
            : undefined
        }
        confirmLabel="Hapus"
        variant="danger"
        loading={hapus.deleting}
        onConfirm={hapus.confirm}
        onCancel={hapus.cancel}
      />
    </div>
  );
}
