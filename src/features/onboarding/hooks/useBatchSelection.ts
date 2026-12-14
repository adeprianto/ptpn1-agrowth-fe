"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getBatches } from "../api/onboardingApi";
import type { BatchListItem } from "../types/onboarding";

/** Batch bawaan: yang sedang berjalan, kalau tidak ada yang terbaru. */
function pickDefaultBatch(batches: BatchListItem[] | null): number | null {
  if (!batches?.length) return null;
  return (batches.find((b) => b.status.value === "berjalan") ?? batches[0]).id;
}

/**
 * Daftar batch + batch yang sedang dipilih. Pilihan disimpan di `?batch_id=`
 * (lewat `router.replace`) supaya bisa dibagikan dan terbawa antarhalaman.
 */
export function useBatchSelection(initialBatchId: number | null) {
  const router = useRouter();
  const pathname = usePathname();
  const batches = useAsyncData(async (signal) => (await getBatches(signal)).data);
  const [selected, setSelected] = useState<number | null>(initialBatchId);

  const list = batches.data ?? [];
  // id dari URL yang tidak ada di daftar diabaikan
  const valid = selected !== null && list.some((b) => b.id === selected);
  const batchId = valid ? selected : pickDefaultBatch(batches.data);
  const batch = list.find((b) => b.id === batchId) ?? null;

  function selectBatch(id: number) {
    setSelected(id);
    router.replace(`${pathname}?batch_id=${id}`, { scroll: false });
  }

  return {
    batches: list,
    batchesLoading: batches.loading,
    batchesError: batches.error,
    batchId,
    batch,
    selectBatch,
  };
}
