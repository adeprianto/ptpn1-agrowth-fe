import { Badge, type BadgeTone } from "@/components/ui";
import type { RecruitmentSource } from "../../types/onboarding";

/**
 * Internal = hijau tema (primary), eksternal = biru tema (tertiary). Warna
 * yang sama dipakai di grafik hub supaya satu sumber selalu satu warna.
 */
export const RECRUITMENT_COLORS: Record<RecruitmentSource, string> = {
  internal: "#009966", // primary-600
  eksternal: "#4080c0", // tertiary-600
};

const TONE: Record<RecruitmentSource, BadgeTone> = {
  internal: "emerald",
  eksternal: "blue",
};

export const RECRUITMENT_LABELS: Record<RecruitmentSource, string> = {
  internal: "Internal",
  eksternal: "Eksternal",
};

export function RecruitmentBadge({ source }: { source: RecruitmentSource }) {
  return <Badge tone={TONE[source]}>{RECRUITMENT_LABELS[source]}</Badge>;
}
