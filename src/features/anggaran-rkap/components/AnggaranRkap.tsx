"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Banknote, CalendarClock, Landmark, Wallet } from "lucide-react";
import { cn } from "cn";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { PageHeader } from "@/components/shared/PageHeader";
import { SummaryStatCard } from "@/components/shared/SummaryStatCard";
import { useUnsavedChangesGuard } from "@/components/shared/UnsavedChangesProvider";
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  Field,
  Select,
  Skeleton,
  TabBar,
  useToast,
} from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAuth } from "@/hooks/useAuth";
import { ApiError } from "@/lib/http-client";
import { formatRupiah } from "@/lib/format";
import type {
  RkapBudgetCategory,
  RkapBudgetEntity,
  RkapBudgetSheet,
} from "@/types/api/rkap-budget";
import { getAnggaranRkap, simpanAnggaranRkap } from "../api/anggaranApi";
import {
  JENIS_ANGGARAN,
  MAKS_DIGIT,
  bannerPeriode,
  cellErrorsFrom,
  cellKey,
  filterDariUrl,
  infoPeriodeAdmin,
  infoTerakhirDiubah,
  isAdminAnggaran,
  jenisDenganError,
  jumlahDiubah,
  jumlahTerisi,
  queryFilter,
  setCell,
  tahunOptions,
  toPayload,
  totalAnggaran,
  type DraftCells,
  type FilterAnggaran,
  type JenisTampilan,
} from "../model/anggaran";
import { KONSOLIDASI_PATH } from "../model/konsolidasi";
import { AnggaranGrid } from "./AnggaranGrid";
import { TargetRkapCard } from "./TargetRkapCard";
import { UploadAnggaranRkap } from "./UploadAnggaranRkap";
import { BarisPerbandingan, KeteranganTabel } from "./tableKonsolidasi";

const TANPA_DRAFT: DraftCells = {};

/** Draft dan error hanya berlaku untuk lembar yang sama (tahun + entity + versi simpan). */
function lembarKey(sheet: RkapBudgetSheet | null): string {
  return sheet
    ? `${sheet.year}:${sheet.entity.id}:${sheet.updated_at ?? ""}`
    : "";
}

/**
 * Halaman Anggaran RKAP: isian anggaran LPP dan Non-LPP per kategori RKAP ×
 * bulan untuk Head Office dan Regional. Total setahun = jumlah 12 bulan;
 * dipakai sebagai kolom Anggaran / Sisa di Realisasi RKAP.
 *
 * Akses: admin (HO) memilih entity mana pun dan bisa mengubah kapan saja;
 * Regional hanya miliknya sendiri dan hanya selama periode pengisian atau
 * perpanjangannya; Unit tidak punya akses.
 */
export default function AnggaranRkap() {
  const { user } = useAuth();

  // menu sudah disembunyikan untuk Unit; ini menjaga kalau URL dibuka langsung
  if (user.role === "UNIT" && !user.isAdmin) {
    return (
      <Alert tone="warning" title="Tidak tersedia">
        Anggaran RKAP tidak tersedia untuk akun unit.{" "}
        <ButtonLink href="/dashboard" variant="ghost" size="sm">
          Kembali ke Dashboard
        </ButtonLink>
      </Alert>
    );
  }

  return <AnggaranRkapIsi />;
}

function AnggaranRkapIsi() {
  const { user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const admin = isAdminAnggaran(user);
  const tahunIni = new Date().getFullYear();

  // tahun + entity disimpan di URL supaya "Lihat / ubah" dari Konsolidasi langsung ke lembarnya
  const filter = filterDariUrl(searchParams, tahunIni);
  const [jenis, setJenis] = useState<JenisTampilan>("lpp");
  const [bandingkanAktif, setBandingkanAktif] = useState(true);
  const [opsiEntity, setOpsiEntity] = useState<RkapBudgetEntity[]>([]);
  const [draftState, setDraftState] = useState<{
    key: string;
    cells: DraftCells;
  }>({ key: "", cells: {} });
  const [saved, setSaved] = useState<{
    key: string;
    sheet: RkapBudgetSheet;
  } | null>(null);
  const [saveError, setSaveError] = useState<{
    key: string;
    message: string;
    cells: Record<string, string>;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const filterKey = `${filter.tahun}:${filter.entityId ?? ""}`;
  const { data, loading, error } = useAsyncData(
    (signal) =>
      getAnggaranRkap(
        { tahun: filter.tahun, entityId: filter.entityId },
        signal,
      ).then((sheet) => {
        // pilihan entity disimpan terpisah supaya dropdown tidak kosong saat filter berganti
        setOpsiEntity(sheet.entities);
        return sheet;
      }),
    { deps: [filter.tahun, filter.entityId, user.id] },
  );

  // hasil simpan langsung dipakai, tanpa memuat ulang lembar yang sama
  const sheet = saved?.key === filterKey ? saved.sheet : data;
  const key = lembarKey(sheet);
  const draft = draftState.key === key ? draftState.cells : TANPA_DRAFT;
  const errorAktif = saveError?.key === key ? saveError : null;
  const totalDiubah = Object.keys(draft).length;
  const dirty = totalDiubah > 0;
  const editable = sheet?.can_edit ?? false;

  useUnsavedChangesGuard(dirty);

  const total = sheet ? totalAnggaran(sheet.categories, draft) : null;
  const selPerJenis = (sheet?.categories.length ?? 0) * 12;
  const terisi = sheet
    ? {
        lpp: jumlahTerisi(sheet.categories, "lpp", draft),
        nonLpp: jumlahTerisi(sheet.categories, "non_lpp", draft),
      }
    : null;
  const banner =
    sheet && !admin ? bannerPeriode(sheet.period, sheet.entity.name) : null;
  const tahunLalu = filter.tahun - 1;
  const adaDataLalu = sheet?.previous.totals.all != null;
  const bandingkan = bandingkanAktif && adaDataLalu;
  const filterTerkunci = dirty || saving;

  function ubahFilter(next: FilterAnggaran) {
    setSaved(null);
    setSaveError(null);
    setConfirmDiscard(false);
    router.replace(`${pathname}${queryFilter(next)}`, { scroll: false });
  }

  function ubahSel(
    kategori: RkapBudgetCategory,
    bulanIndex: number,
    digits: string,
  ) {
    // tab Gabungan hanya dibaca; selnya tidak pernah bisa diubah
    if (jenis === "all") return;

    setDraftState({
      key,
      cells: setCell(
        draft,
        kategori,
        jenis,
        bulanIndex,
        digits.slice(0, MAKS_DIGIT),
      ),
    });
    setConfirmDiscard(false);

    // pesan error sel itu hilang begitu isinya diperbaiki, tidak menunggu simpan berikutnya
    const errorKey = cellKey(jenis, kategori.id, bulanIndex);
    if (errorAktif?.cells[errorKey]) {
      const sisa = { ...errorAktif.cells };
      delete sisa[errorKey];
      setSaveError({ ...errorAktif, cells: sisa });
    }
  }

  function batalkan() {
    setDraftState({ key: "", cells: {} });
    setSaveError(null);
    setConfirmDiscard(false);
  }

  async function simpan() {
    if (!sheet || !dirty) return;

    const payload = toPayload(sheet, draft);
    setSaving(true);
    setSaveError(null);

    try {
      const hasil = await simpanAnggaranRkap(payload);
      setSaved({ key: filterKey, sheet: hasil });
      setDraftState({ key: "", cells: {} });
      toast.success(
        "Anggaran RKAP berhasil disimpan",
        `${hasil.entity.name} · ${hasil.year}`,
      );
    } catch (caught) {
      const cells =
        caught instanceof ApiError
          ? cellErrorsFrom(payload, caught.errors)
          : {};
      setSaveError({ key, message: (caught as Error).message, cells });

      // buka tab yang selnya bermasalah supaya error-nya langsung terlihat
      const jenisError = jenisDenganError(cells);
      if (jenisError) setJenis(jenisError);
    } finally {
      setSaving(false);
    }
  }

  const perbandingan = (sekarang: number | null, lalu: number | null) =>
    bandingkan ? (
      <BarisPerbandingan
        sekarang={sekarang}
        lalu={lalu}
        tahunLalu={tahunLalu}
      />
    ) : undefined;

  const entityOptions = opsiEntity.map((entity) => ({
    value: String(entity.id),
    label: entity.name,
  }));
  const bisaPilihEntity = opsiEntity.length > 1;
  const tabs: { value: JenisTampilan; label: string }[] = [
    ...JENIS_ANGGARAN.map(({ kind, label }) => {
      const diubah = jumlahDiubah(draft, kind);
      return {
        value: kind,
        label: diubah > 0 ? `${label} · ${diubah} diubah` : label,
      };
    }),
    { value: "all", label: "Gabungan LPP + Non-LPP" },
  ];

  return (
    <div className="space-y-4">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Anggaran RKAP" },
        ]}
      />

      <PageHeader
        title="Anggaran RKAP"
        description="Anggaran LPP dan Non-LPP per bulan untuk setiap kategori RKAP. Total setahun adalah jumlah 12 bulan, dan menjadi kolom Anggaran dan Sisa Anggaran di halaman Realisasi RKAP."
        action={
          sheet &&
          editable && (
            <div className="flex flex-wrap gap-2">
              {/* isi seluruh lembar dari Excel; template berisi angka tersimpan entity + tahun ini */}
              <UploadAnggaranRkap
                tahun={sheet.year}
                entity={sheet.entity}
                disabledReason={
                  dirty || saving
                    ? "Simpan atau batalkan perubahan di tabel dulu sebelum upload Excel."
                    : undefined
                }
                onSaved={(hasil) => {
                  setSaved({ key: filterKey, sheet: hasil });
                  setSaveError(null);
                }}
              />
            </div>
          )
        }
      />

      {/* Filter ------------------------------------------------------------- */}
      <Card>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Tahun Anggaran">
            <Select
              value={String(filter.tahun)}
              options={tahunOptions(tahunIni)}
              disabled={filterTerkunci}
              onChange={(event) =>
                ubahFilter({ ...filter, tahun: Number(event.target.value) })
              }
            />
          </Field>
          <Field label="Entity">
            <Select
              value={String(
                (bisaPilihEntity ? filter.entityId : null) ??
                  opsiEntity[0]?.id ??
                  "",
              )}
              options={entityOptions}
              placeholder={opsiEntity.length === 0 ? "Memuat..." : undefined}
              disabled={!bisaPilihEntity || filterTerkunci}
              onChange={(event) =>
                ubahFilter({ ...filter, entityId: Number(event.target.value) })
              }
            />
          </Field>
        </div>
        {dirty && (
          <p className="mt-3 text-xs text-slate-500">
            Simpan atau batalkan perubahan dulu untuk mengganti tahun / entity.
          </p>
        )}
      </Card>

      {error && <Alert tone="error">Gagal memuat anggaran RKAP: {error}</Alert>}

      {/* Periode: satu baris info untuk admin, banner status untuk Regional */}
      {admin && sheet && (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 sm:flex-row sm:items-center sm:justify-between">
          <p>{infoPeriodeAdmin(sheet)}</p>
          <ButtonLink
            href={KONSOLIDASI_PATH}
            variant="outline"
            size="sm"
            icon={CalendarClock}
            className="shrink-0"
          >
            Atur di Konsolidasi
          </ButtonLink>
        </div>
      )}
      {banner && (
        <Alert tone={banner.tone} title={banner.title}>
          {banner.text}
        </Alert>
      )}

      {sheet && total?.all === null && (
        <Alert tone="info">
          {editable
            ? `Anggaran ${sheet.entity.name} tahun ${sheet.year} belum diisi. Isi nominal per bulan di tabel di bawah, lalu simpan.`
            : `Anggaran ${sheet.entity.name} tahun ${sheet.year} belum diisi.`}
        </Alert>
      )}

      {/* Ringkasan ---------------------------------------------------------- */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryStatCard
          label={`Total Anggaran ${filter.tahun}`}
          value={total ? formatRupiah(total.all) : "-"}
          hint={
            terisi
              ? `${terisi.lpp + terisi.nonLpp}/${selPerJenis * 2} sel terisi${dirty ? ", termasuk yang belum disimpan" : ""}`
              : "Gabungan LPP dan Non-LPP"
          }
          icon={Wallet}
          loading={loading && !sheet}
          footer={perbandingan(
            total?.all ?? null,
            sheet?.previous.totals.all ?? null,
          )}
        />
        <SummaryStatCard
          label="Anggaran LPP"
          value={total ? formatRupiah(total.lpp) : "-"}
          hint={terisi ? `${terisi.lpp}/${selPerJenis} sel terisi` : undefined}
          icon={Landmark}
          loading={loading && !sheet}
          footer={perbandingan(
            total?.lpp ?? null,
            sheet?.previous.totals.lpp ?? null,
          )}
        />
        <SummaryStatCard
          label="Anggaran Non-LPP"
          value={total ? formatRupiah(total.nonLpp) : "-"}
          hint={
            terisi ? `${terisi.nonLpp}/${selPerJenis} sel terisi` : undefined
          }
          icon={Banknote}
          loading={loading && !sheet}
          footer={perbandingan(
            total?.nonLpp ?? null,
            sheet?.previous.totals.non_lpp ?? null,
          )}
        />
      </div>

      {/* Tabel isian -------------------------------------------------------- */}
      <Card padding="roomy">
        <CardHeader
          title={
            sheet
              ? `Anggaran ${sheet.entity.name} · ${sheet.year}`
              : "Anggaran per Bulan"
          }
          description={sheet ? infoTerakhirDiubah(sheet) : "Memuat anggaran..."}
          action={
            dirty ? (
              <Badge tone="amber">Belum disimpan</Badge>
            ) : sheet && !editable ? (
              <Badge tone="slate">Mode baca saja</Badge>
            ) : undefined
          }
        />
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <TabBar tabs={tabs} value={jenis} onChange={setJenis} />
          <div className="flex flex-col gap-1 lg:items-end">
            <label
              className={cn(
                "flex items-center gap-2 text-sm",
                adaDataLalu
                  ? "cursor-pointer text-slate-700"
                  : "cursor-not-allowed text-slate-400",
              )}
            >
              <input
                type="checkbox"
                className="h-4 w-4 cursor-pointer rounded accent-primary-600 disabled:cursor-not-allowed"
                checked={bandingkan}
                disabled={!adaDataLalu}
                onChange={(event) => setBandingkanAktif(event.target.checked)}
              />
              Bandingkan dengan anggaran {tahunLalu}
            </label>
            {sheet && !adaDataLalu && (
              <p className="text-xs text-slate-500">
                Belum ada anggaran {tahunLalu} untuk dibandingkan.
              </p>
            )}
          </div>
        </div>
        {jenis === "all" ? (
          <p className="mt-3 text-xs text-slate-500">
            Jumlah anggaran LPP dan Non-LPP per bulan, termasuk perubahan yang
            belum disimpan. Hanya untuk dilihat; ubah nilainya di tab LPP atau
            Non-LPP.
          </p>
        ) : (
          editable && (
            <p className="mt-3 text-xs text-slate-500">
              Geser tabel ke kanan untuk bulan berikutnya. Perubahan di tab LPP
              dan Non-LPP tersimpan bersama.
            </p>
          )
        )}
        <div className="mt-4">
          {sheet ? (
            <AnggaranGrid
              categories={sheet.categories}
              jenis={jenis}
              draft={draft}
              editable={editable}
              disabled={saving}
              errors={errorAktif?.cells ?? {}}
              previous={bandingkan ? sheet.previous : null}
              onCellChange={ubahSel}
            />
          ) : loading ? (
            <Skeleton className="h-160 rounded-2xl" />
          ) : null}
        </div>
        {sheet && (
          <KeteranganTabel bandingkan={bandingkan} tahunLalu={tahunLalu}>
            {editable && (
              <li>
                <span className="rounded bg-secondary-50 px-1 text-secondary-800">
                  Sel kuning
                </span>{" "}
                = diubah, belum disimpan.
              </li>
            )}
          </KeteranganTabel>
        )}
      </Card>

      {sheet && <TargetRkapCard tahun={sheet.year} entityId={sheet.entity.id} />}

      {/* Aksi simpan -------------------------------------------------------- */}
      {editable && dirty && (
        <div
          role="region"
          aria-label="Perubahan belum disimpan"
          className="sticky bottom-4 z-20 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-lg shadow-slate-900/10 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="text-sm">
            <p className="font-medium text-slate-900">
              {totalDiubah} perubahan belum disimpan
            </p>
            {errorAktif ? (
              <p className="text-rose-600">{errorAktif.message}</p>
            ) : (
              <p className="text-slate-500">
                Perubahan di tab LPP dan Non-LPP tersimpan bersama.
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {confirmDiscard ? (
              <>
                <span className="text-sm text-slate-700">
                  Kembalikan ke data tersimpan?
                </span>
                <Button
                  variant="ghost"
                  onClick={() => setConfirmDiscard(false)}
                  disabled={saving}
                >
                  Tidak
                </Button>
                <Button variant="danger" onClick={batalkan} disabled={saving}>
                  Ya, batalkan
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  onClick={() => setConfirmDiscard(true)}
                  disabled={saving}
                >
                  Batalkan perubahan
                </Button>
                <Button onClick={simpan} loading={saving}>
                  Simpan anggaran
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
