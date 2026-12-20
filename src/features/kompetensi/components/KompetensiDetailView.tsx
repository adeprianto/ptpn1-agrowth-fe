"use client";

import type { ReactNode } from "react";
import { Pencil } from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { DetailPageState } from "@/components/shared/DetailPageState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Badge, ButtonLink, Card, CardHeader, StaticValue, TagChipList } from "@/components/ui";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useAuth } from "@/hooks/useAuth";
import { canManageHeadOffice } from "@/types/auth";
import { getKompetensi } from "../api/kompetensi";

/** Satu nilai hanya-baca di dalam `<dl>`: tampilannya sama dengan label isian form. */
function Info({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="mb-1.5 text-sm font-medium text-slate-700">{label}</dt>
      <dd>
        <StaticValue>{children}</StaticValue>
      </dd>
    </div>
  );
}

/** Daftar butir (skill/knowledge/spesialisasi) sebagai chip, atau "-" kalau kosong. */
function Butir({ judul, items }: { judul: string; items: string[] }) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
        {judul}
        <Badge tone="slate" className="px-2 py-0.5">
          {items.length}
        </Badge>
      </p>
      {items.length > 0 ? <TagChipList tags={items} /> : <p className="text-sm text-slate-500">-</p>}
    </div>
  );
}

/** Detail satu kompetensi: identitas, definisi, skill & knowledge, lalu uraian level 1–6. */
export function KompetensiDetailView({ kompetensiId }: { kompetensiId: string }) {
  const query = useAsyncData((signal) => getKompetensi(kompetensiId, signal), { deps: [kompetensiId] });
  const data = query.data;
  const canManage = canManageHeadOffice(useAuth().user);

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Master Kompetensi", href: "/dashboard/kompetensi" },
          { label: data?.kode ?? "Detail" },
        ]}
      />

      {!data ? (
        <DetailPageState
          query={query}
          resource="kompetensi"
          backHref="/dashboard/kompetensi"
          backLabel="Kembali ke Master Kompetensi"
        />
      ) : (
        <>
          <PageHeader
            title={data.nama}
            description={data.namaEn ?? undefined}
            action={
              canManage && (
                <ButtonLink href={`/dashboard/kompetensi/${data.id}/edit`} size="lg" icon={Pencil}>
                  Ubah Kompetensi
                </ButtonLink>
              )
            }
          />

          <Card padding="roomy">
            <CardHeader title="Informasi Kompetensi" />
            <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
              <Info label="Kode">{data.kode}</Info>
              <Info label="Rumpun">{data.rumpun}</Info>
              <Info label="Nama (English)">{data.namaEn ?? "-"}</Info>
              <Info label="Definisi" className="sm:col-span-3">
                {data.definisi ?? "-"}
              </Info>
            </dl>
          </Card>

          <Card padding="roomy">
            <CardHeader title="Skill & Knowledge" />
            <div className="mt-5 space-y-5">
              <Butir judul="Skill" items={data.skill} />
              <Butir judul="Knowledge" items={data.knowledge} />
              {data.spesialisasi.length > 0 && <Butir judul="Spesialisasi" items={data.spesialisasi} />}
            </div>
          </Card>

          <Card padding="roomy">
            <CardHeader
              title="Level Kompetensi"
              description="Uraian perilaku yang diharapkan di setiap level; jabatan nantinya menetapkan level minimal yang dibutuhkan"
            />
            <ol className="mt-5 space-y-3">
              {data.level.map((row) => (
                <li
                  key={row.level}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-4 sm:grid-cols-[11rem_1fr] sm:gap-4"
                >
                  <div>
                    <Badge tone="slate">Level {row.level}</Badge>
                    <p className="mt-1.5 text-sm font-semibold text-slate-800">{row.label}</p>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-600">
                    {row.uraian ?? <span className="text-slate-500">Belum diisi</span>}
                  </p>
                </li>
              ))}
            </ol>
          </Card>
        </>
      )}
    </div>
  );
}
