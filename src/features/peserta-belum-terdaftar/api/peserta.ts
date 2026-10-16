import type { SelectOption } from "@/components/ui";
import { apiGet, apiPut } from "@/lib/http-client";
import type { CostAllocationEntity } from "@/types/api/training-realization";
import type {
  UnregisteredParticipantRelink,
  UnregisteredParticipantResource,
  UnregisteredParticipantSummary,
} from "@/types/api/unregistered-participant";
import {
  toPesertaBelumTerdaftar,
  toPesertaPayload,
  type PesertaFormValues,
  type StatusPeserta,
} from "../model/peserta";

export interface PesertaQuery {
  search?: string;
  sap?: string;
  nama?: string;
  status?: StatusPeserta[];
  levelBod?: string[];
  entityIds?: string[];
  sort?: string;
  direction?: "asc" | "desc";
  page?: number;
  perPage?: number;
}

/** GET /api/unregistered-participants */
export async function getPesertaBelumTerdaftarList(query: PesertaQuery = {}, signal?: AbortSignal) {
  const { data, meta } = await apiGet<UnregisteredParticipantResource[]>(
    "/api/unregistered-participants",
    {
      search: query.search,
      sap: query.sap,
      name: query.nama,
      status: query.status,
      level_bod: query.levelBod,
      entity_id: query.entityIds,
      sort: query.sort,
      direction: query.direction,
      page: query.page,
      per_page: query.perPage,
    },
    signal,
  );

  return { rows: data.map(toPesertaBelumTerdaftar), meta };
}

/** GET /api/unregistered-participants/summary — jumlah per status */
export async function getPesertaBelumTerdaftarSummary(signal?: AbortSignal) {
  const { data } = await apiGet<UnregisteredParticipantSummary>(
    "/api/unregistered-participants/summary",
    undefined,
    signal,
  );

  return data;
}

/** GET /api/unregistered-participants/{id} — beserta laporan yang memuatnya */
export async function getPesertaBelumTerdaftar(id: string, signal?: AbortSignal) {
  const { data } = await apiGet<UnregisteredParticipantResource>(
    `/api/unregistered-participants/${id}`,
    undefined,
    signal,
  );

  return toPesertaBelumTerdaftar(data);
}

/** Pilihan entity peserta: Head Office & Regional (sama dengan pilihan alokasi biaya laporan). */
export async function getEntityOptions(signal?: AbortSignal): Promise<SelectOption[]> {
  const { data } = await apiGet<CostAllocationEntity[]>(
    "/api/training-realizations/cost-allocations",
    undefined,
    signal,
  );

  return data.map((entity) => ({ value: String(entity.id), label: entity.name }));
}

/**
 * PUT /api/unregistered-participants/{id}. Kalau no SAP diubah dan cocok
 * dengan data karyawan, backend langsung memindahkan laporannya (`relink`).
 */
export async function updatePesertaBelumTerdaftar(id: string, values: PesertaFormValues) {
  const { data, message } = await apiPut<{
    participant: UnregisteredParticipantResource;
    relink: UnregisteredParticipantRelink | null;
  }>(`/api/unregistered-participants/${id}`, toPesertaPayload(values));

  return { peserta: toPesertaBelumTerdaftar(data.participant), relink: data.relink, message };
}
