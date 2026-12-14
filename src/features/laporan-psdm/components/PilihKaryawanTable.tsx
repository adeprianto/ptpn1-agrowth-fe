"use client";

import { useMemo } from "react";
import {
  createDataTableColumnHelper,
  DataTable,
  defineTableConfig,
  filterList,
  filterText,
  rowNumberColumn,
  selectColumn,
  useServerDataTable,
} from "@/components/shared/data-table";
import { Alert } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAuth } from "@/hooks/useAuth";
import { orDash } from "@/lib/format";
import { ENTITY_TIPE_LABEL } from "@/features/organisasi/model/entity";
import {
  getEmployeeFilterOptions,
  getEmployeeList,
  type PegawaiSortKey,
} from "@/features/pegawai/api/pegawai";
import { levelBodLabel, type Pegawai } from "@/features/pegawai/model/pegawai";
import AuthUser from "@/types/auth";

const col = createDataTableColumnHelper<Pegawai>();

/**
 * Kolom mana yang punya filter, sesuai tingkat admin yang sedang login.
 *
 * Karyawan yang tampil sudah dibatasi backend sesuai cakupan akun:
 * - Head Office -> semua karyawan, jadi Regional & Entity bisa difilter
 * - Regional    -> hanya karyawan di regionalnya, jadi Regional sudah pasti
 *                  (tanpa filter), Entity/Unit masih bisa difilter
 * - Unit        -> hanya karyawan di unitnya, jadi tidak ada yang perlu difilter
 */
function filterUntuk(user: AuthUser): { regional: boolean; entity: boolean } {
  return user.isAdmin
    ? { regional: true, entity: true }
    : { regional: false, entity: false };
}

/** Keterangan di atas tabel untuk admin yang datanya sudah dibatasi. */
function scopeDescription(user: AuthUser): string | null {
  return user.isAdmin ? null : `Menampilkan karyawan di ${user.officeName}.`;
}
/** Bentuk minimal satu peserta: `pegawaiId` null untuk peserta tanpa data karyawan. */
interface PesertaTerpilih {
  pegawaiId: string | null;
}

interface PilihKaryawanTableProps<TPeserta extends PesertaTerpilih> {
  /** Karyawan yang sudah dicentang (dipegang oleh form) */
  peserta: TPeserta[];
  /** Dipanggil dengan daftar peserta yang baru setiap kali centang berubah */
  onChange: (peserta: TPeserta[]) => void;
  /**
   * Ubah karyawan yang baru dicentang menjadi peserta form. Harus beridentitas
   * tetap (fungsi di luar komponen atau useCallback) supaya tabel tidak dibuat ulang.
   */
  toPeserta: (pegawai: Pegawai) => TPeserta;
  /**
   * Batasi ke satu regional beserta unit di bawahnya, mis. regional pelapor
   * laporan Program Budaya. Filter kolom Regional ikut disembunyikan.
   */
  regionalId?: string;
  disabled?: boolean;
}

/**
 * Tabel direktori karyawan untuk memilih peserta pelatihan.
 *
 * Data karyawan diambil per halaman dari API, sedangkan daftar yang
 * dicentang disimpan di form — jadi pilihan tidak hilang saat pindah halaman
 * atau mengganti pencarian.
 *
 * Dipakai form Laporan PSDM, form angkatan PLDP, dan laporan entity Program
 * Budaya; masing-masing memberi
 * `toPeserta` sendiri. Peserta tanpa `pegawaiId` (mis. alumni PLDP yang
 * sudah tidak ada di data karyawan) tidak pernah tersentuh oleh centang.
 */
export function PilihKaryawanTable<TPeserta extends PesertaTerpilih>({
  peserta,
  onChange,
  toPeserta,
  regionalId,
  disabled = false,
}: PilihKaryawanTableProps<TPeserta>) {
  const { user } = useAuth();
  const bolehFilter = useMemo(
    () =>
      regionalId
        ? { ...filterUntuk(user), regional: false }
        : filterUntuk(user),
    [regionalId, user],
  );

  const { tableState, rows, total, loading, error, startIndex } =
    useServerDataTable<Pegawai>({
      defaultSorting: [{ id: "name", desc: false }],
      deps: [regionalId],
      // id kolom di tabel = nama parameter cari/filter/sort di backend
      fetcher: ({ filters, sort, direction, page, perPage }, signal) =>
        getEmployeeList(
          {
            nik: filterText(filters.nik),
            name: filterText(filters.name),
            positionTitleIds: filterList(filters.posisi),
            regionalIds: regionalId
              ? [regionalId]
              : filterList(filters.regional),
            entityIds: filterList(filters.entity),
            levelBod: filterList(filters.level),
            sort: sort as PegawaiSortKey | undefined,
            direction,
            page,
            perPage,
          },
          signal,
        ).then((res) => ({
          rows: res.rows,
          total: res.meta?.total ?? res.rows.length,
        })),
    });

  // isi checklist filter kolom Regional & Entity (sudah dibatasi backend sesuai akun)
  const { data: options } = useAsyncData(getEmployeeFilterOptions);

  const config = useMemo(() => {
    const regionalOptions =
      options?.regionals.map((regional) => ({
        value: regional.id,
        label: regional.nama,
      })) ?? [];

    // dikelompokkan per jenis: Head Office / Regional / Unit
    const entityOptions =
      options?.entities.map((entity) => ({
        value: entity.id,
        label: entity.nama,
        group: ENTITY_TIPE_LABEL[entity.tipe],
      })) ?? [];

    // mis. value "3" -> label "BOD-3"
    const levelBodOptions =
      options?.levelBod.map((level) => ({
        value: String(level),
        label: levelBodLabel(level),
      })) ?? [];

    const jabatanOptions =
      options?.jabatan.map((jabatan) => ({
        value: jabatan.id,
        label: jabatan.nama,
      })) ?? [];

    const terpilih = new Set(peserta.map((item) => item.pegawaiId));

    /** Centang atau lepas satu karyawan. */
    function toggleOne(pegawai: Pegawai, checked: boolean) {
      onChange(
        checked
          ? [...peserta, toPeserta(pegawai)]
          : peserta.filter((item) => item.pegawaiId !== pegawai.id),
      );
    }

    /** Centang atau lepas semua karyawan yang tampil di halaman ini. */
    function toggleCurrentPage(checked: boolean) {
      const idHalamanIni = new Set(rows.map((pegawai) => pegawai.id));

      onChange(
        checked
          ? [
              ...peserta,
              ...rows
                .filter((pegawai) => !terpilih.has(pegawai.id))
                .map(toPeserta),
            ]
          : peserta.filter(
              (item) =>
                item.pegawaiId === null || !idHalamanIni.has(item.pegawaiId),
            ),
      );
    }

    return defineTableConfig<Pegawai>({
      getRowId: (row) => row.id,
      tableClassName: "min-w-280",
      density: "compact",
      emptyMessage:
        "Tidak ada karyawan yang cocok dengan pencarian atau filter.",
      columns: col.columns([
        selectColumn<Pegawai>({
          isSelected: (row) => terpilih.has(row.id),
          onToggle: toggleOne,
          allSelected:
            rows.length > 0 && rows.every((row) => terpilih.has(row.id)),
          onToggleAll: toggleCurrentPage,
          ariaLabel: (row) => `Pilih ${row.nama}`,
          disabled,
        }),
        rowNumberColumn<Pegawai>(startIndex),
        col.accessor("nik", {
          id: "nik",
          header: "NIK",
          meta: {
            search: { placeholder: "Cari NIK..." },
            nowrap: true,
            cellClassName: "font-mono text-xs text-slate-700",
          },
        }),
        col.accessor("nama", {
          id: "name",
          header: "Nama Karyawan",
          meta: {
            search: { placeholder: "Cari nama..." },
            cellClassName: "font-medium text-slate-800",
          },
        }),
        col.accessor("regional", {
          id: "regional",
          header: "Regional",
          meta: {
            filter: bolehFilter.regional
              ? { options: regionalOptions }
              : undefined,
            nowrap: true,
            cellClassName: "text-slate-700",
          },
        }),
        col.accessor("penempatanNama", {
          id: "entity",
          header: "Entity / Unit Penempatan",
          enableSorting: false,
          meta: {
            filter: bolehFilter.entity ? { options: entityOptions } : undefined,
            cellClassName: "text-slate-700",
          },
        }),
        col.accessor((row) => row.jabatan ?? "", {
          id: "posisi",
          header: "Jabatan",
          meta: {
            filter: { options: jabatanOptions },
            cellClassName: "text-slate-700",
          },
          cell: ({ getValue }) => orDash(getValue() as string),
        }),
        col.accessor("levelBod", {
          id: "level",
          header: "BOD Level",
          meta: {
            filter: { options: levelBodOptions },
            nowrap: true,
            cellClassName: "text-slate-700",
          },
          cell: ({ getValue }) => levelBodLabel(getValue()),
        }),
        col.accessor((row) => row.personGrade ?? "", {
          id: "person_grade",
          header: "Person Grade",
          meta: { nowrap: true, cellClassName: "text-slate-700" },
          cell: ({ getValue }) => orDash(getValue() as string),
        }),
      ]),
    });
  }, [
    peserta,
    onChange,
    toPeserta,
    rows,
    startIndex,
    bolehFilter,
    options,
    disabled,
  ]);

  const keterangan = scopeDescription(user);

  return (
    <div className="space-y-3">
      {keterangan && <p className="text-sm text-slate-500">{keterangan}</p>}
      {error && <Alert tone="error">Gagal memuat data karyawan: {error}</Alert>}

      <DataTable
        config={config}
        data={rows}
        rowCount={total}
        tableState={tableState}
        loading={loading}
      />
    </div>
  );
}
