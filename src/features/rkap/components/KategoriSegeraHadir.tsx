import {
  ClipboardCheck,
  Lightbulb,
  MessagesSquare,
  Shapes,
  UserCheck,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, EmptyState } from "@/components/ui";

interface KategoriInfo {
  title: string;
  desc: string;
  icon: LucideIcon;
}

/**
 * Kategori RKAP Non-PSDM yang halaman pencatatannya belum dibuat. Dulu
 * tampil sebagai kartu "Segera hadir" di hub Program Pengembangan; hub itu
 * dihapus dan tiap kategori kini punya menu sendiri di sidebar.
 */
export const KATEGORI_SEGERA_HADIR = {
  assessment: {
    title: "Assessment",
    desc: "Pengukuran kompetensi dan potensi karyawan untuk pemetaan talenta.",
    icon: ClipboardCheck,
  },
  rekrutmen: {
    title: "Rekrutmen",
    desc: "Biaya dan kegiatan pengadaan karyawan baru.",
    icon: UserPlus,
  },
  onboarding: {
    title: "Onboarding",
    desc: "Program orientasi dan pembekalan karyawan baru.",
    icon: UserCheck,
  },
  "inovasi-riset": {
    title: "Inovasi & Riset",
    desc: "Kegiatan inovasi dan riset pengembangan SDM.",
    icon: Lightbulb,
  },
  "konsultasi-pengembangan-sdm": {
    title: "Konsultasi Pengembangan SDM",
    desc: "Jasa konsultan untuk pengembangan SDM perusahaan.",
    icon: MessagesSquare,
  },
  "program-pengembangan-lain": {
    title: "Program Pengembangan Lain",
    desc: "Program pengembangan di luar kategori-kategori lainnya.",
    icon: Shapes,
  },
} satisfies Record<string, KategoriInfo>;

export type KategoriSegeraHadirId = keyof typeof KATEGORI_SEGERA_HADIR;

/** Halaman sementara untuk kategori yang pencatatan realisasinya belum tersedia. */
export function KategoriSegeraHadir({ kategori }: { kategori: KategoriSegeraHadirId }) {
  const { title, desc, icon } = KATEGORI_SEGERA_HADIR[kategori];

  return (
    <div className="space-y-5">
      <Breadcrumb items={[{ label: "Dashboard", href: "/dashboard" }, { label: title }]} />

      <PageHeader title={title} description={desc} />

      <Card>
        <EmptyState
          icon={icon}
          title="Segera hadir"
          description={`Pencatatan realisasi ${title} belum tersedia.`}
        />
      </Card>
    </div>
  );
}
