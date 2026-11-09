import { Badge, type BadgeTone } from "@/components/ui";
import type { BatchStatus, PhaseScheduleStatus } from "../../types/onboarding";
import { PHASE_STATUS_LABELS } from "../../utils/phase";

/**
 * Warna status mengikuti tema: hijau (primary) = selesai, biru (tertiary) =
 * sedang berjalan, abu = belum mulai.
 */
const PHASE_STATUS_TONE: Record<PhaseScheduleStatus, BadgeTone> = {
  selesai: "emerald",
  berjalan: "blue",
  akan_datang: "slate",
};

export function PhaseStatusBadge({ status }: { status: PhaseScheduleStatus | null }) {
  if (!status) {
    return (
      <Badge tone="slate" variant="outline">
        Belum dijadwalkan
      </Badge>
    );
  }
  return <Badge tone={PHASE_STATUS_TONE[status]}>{PHASE_STATUS_LABELS[status]}</Badge>;
}

const BATCH_STATUS_TONE: Record<BatchStatus, BadgeTone> = {
  draft: "slate",
  berjalan: "blue",
  selesai: "emerald",
};

export const BATCH_STATUS_LABELS: Record<BatchStatus, string> = {
  draft: "Draft",
  berjalan: "Berjalan",
  selesai: "Selesai",
};

export function BatchStatusBadge({ status }: { status: BatchStatus }) {
  return <Badge tone={BATCH_STATUS_TONE[status]}>{BATCH_STATUS_LABELS[status]}</Badge>;
}
