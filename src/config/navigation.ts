import {
  BarChart3,
  LayoutDashboard,
  Network,
  Users,
  BookOpen,
  GraduationCap,
  FileText,
  Award,
  ClipboardCheck,
  Lightbulb,
  MessagesSquare,
  Shapes,
  UserCheck,
  UserPlus,
  UserX,
  Target,
  type LucideIcon,
  Handshake,
  PieChart,
  Activity,
} from "lucide-react";
import type { Role } from "@/types/auth";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: Role[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/**
 * Konfigurasi menu sidebar, dikelompokkan sesuai desain.
 *
 * PENTING: mapping `roles` di bawah ini masih ASUMSI AWAL dari sisi FE
 * (belum dikonfirmasi).
 *
 * "Organisasi" sekarang 1 link ke halaman hub (bukan grup berisi
 * Regional+Unit terpisah lagi) — Regional & Unit diakses lewat kartu di
 * halaman hub itu. Role di-set HO+REGIONAL (union dari role Regional-only
 * dan Unit yang HO+REGIONAL) — tolong dicek juga.
 */
export const navigationConfig: NavGroup[] = [
  {
    label: "Overview",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
        roles: ["HO", "REGIONAL", "UNIT"],
      },
      {
        label: "Organisasi",
        href: "/dashboard/organisasi",
        icon: Network,
        // semua tier bisa membuka Organisasi; isinya otomatis dibatasi backend
        // sesuai cakupan akun (akun Unit hanya melihat unitnya sendiri)
        roles: ["HO", "REGIONAL", "UNIT"],
      },
      {
        label: "Analitik Pengembangan",
        href: "/dashboard/analitik",
        icon: BarChart3,
        // DUMMY — datanya belum dibatasi cakupan akun; lihat features/analytic/api
        roles: ["HO", "REGIONAL", "UNIT"],
      },
    ],
  },
  {
    label: "SDM",
    items: [
      {
        label: "Pegawai",
        href: "/dashboard/pegawai",
        icon: Users,
        roles: ["HO", "REGIONAL", "UNIT"],
      },
      {
        // peserta laporan PSDM hasil upload yang belum ada di data karyawan
        label: "Peserta Belum Terdaftar",
        href: "/dashboard/peserta-belum-terdaftar",
        icon: UserX,
        roles: ["HO", "REGIONAL", "UNIT"],
      },
      {
        label: "Master Kompetensi",
        href: "/dashboard/kompetensi",
        icon: Target,
        // sama dengan master lain: belum ada pembatasan peran di backend
        roles: ["HO", "REGIONAL", "UNIT"],
      },
    ],
  },
  {
    label: "Master Program Pembelajaran",
    items: [
      {
        label: "Penyelenggara",
        href: "/dashboard/penyelenggara-pelatihan",
        icon: GraduationCap,
        roles: ["HO", "REGIONAL", "UNIT"],
      },
      {
        label: "Program Pembelajaran",
        href: "/dashboard/program-pelatihan",
        icon: BookOpen,
        roles: ["HO", "REGIONAL", "UNIT"],
      },
    ],
  },
  {
    label: "Realisasi Program Pembelajaran",
    items: [
      {
        label: "PSDM",
        href: "/dashboard/laporan-psdm",
        icon: FileText,
        roles: ["HO", "REGIONAL", "UNIT"],
      },
      {
        label: "PLDP",
        href: "/dashboard/pldp",
        icon: Award,
        roles: ["HO", "REGIONAL", "UNIT"],
      },
      // Inovasi & Riset, Konsultasi, dan Program Pengembangan Lain
      // halamannya masih "Segera hadir" — lihat
      // features/rkap/components/KategoriSegeraHadir
      {
        label: "Assessment",
        href: "/dashboard/assessment",
        icon: ClipboardCheck,
        // biaya assessment dicatat Head Office saja; nanti ditambah akun full access
        roles: ["HO"],
      },
      {
        label: "Rekrutmen",
        href: "/dashboard/rekrutmen",
        icon: UserPlus,
        // rekrutmen dicatat Head Office saja; nanti ditambah akun full access
        roles: ["HO"],
      },
      {
        label: "Onboarding",
        href: "/dashboard/onboarding",
        icon: UserCheck,
        // modul onboarding (CKP) hanya untuk Head Office; nanti diganti permission
        roles: ["HO"],
      },
      {
        label: "Program Budaya",
        href: "/dashboard/program-budaya",
        icon: Handshake,
        roles: ["HO", "REGIONAL", "UNIT"],
      },
      {
        label: "Inovasi & Riset",
        href: "/dashboard/inovasi-riset",
        icon: Lightbulb,
        roles: ["HO", "REGIONAL", "UNIT"],
      },
      {
        label: "Konsultasi Pengembangan SDM",
        href: "/dashboard/konsultasi-pengembangan-sdm",
        icon: MessagesSquare,
        roles: ["HO", "REGIONAL", "UNIT"],
      },
      {
        label: "Program Pengembangan Lain",
        href: "/dashboard/program-pengembangan-lain",
        icon: Shapes,
        roles: ["HO", "REGIONAL", "UNIT"],
      },
      {
        label: "Realisasi RKAP",
        href: "/dashboard/realisasi-rkap",
        icon: PieChart,
        // gabungan PSDM, PLDP, dan Program Budaya; akun Regional / Unit
        // otomatis hanya melihat regionalnya sendiri (dibatasi backend)
        roles: ["HO", "REGIONAL", "UNIT"],
      },
    ],
  },
  {
    label: "Pengaturan",
    items: [
      // "Log Keamanan" disembunyikan: login/logout pindah ke Log Aktivitas, dan
      // halamannya nanti dijadikan System Log (docs/PLAN-LOG-ACTIVITY.md)
      {
        label: "Log Aktivitas",
        href: "/dashboard/log-aktivitas",
        icon: Activity,
        roles: ["HO"],
      },
    ],
  },
];
