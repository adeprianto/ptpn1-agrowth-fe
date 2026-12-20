/**
 * Akses laporan PSDM / angkatan PLDP yang dibagikan pemiliknya ke entity lain
 * (backend: HasEntityShares). Akses ke Regional berlaku juga untuk Unit-nya.
 */

/** Satu baris `shares` di respons detail; hanya dikirim ke pemilik. */
export interface ReportShareResource {
  entity_id: number;
  code: string;
  name: string;
  /** true = boleh menambah/mengeluarkan karyawannya sendiri */
  can_edit: boolean;
}

export interface ReportSharePayload {
  entity_id: number;
  can_edit: boolean;
}

export interface AksesEntitas {
  entityId: string;
  nama: string;
  bisaEdit: boolean;
}

export function toAksesEntitas(shares: ReportShareResource[] | undefined): AksesEntitas[] {
  return (shares ?? []).map((share) => ({
    entityId: String(share.entity_id),
    nama: share.name,
    bisaEdit: share.can_edit,
  }));
}

export function toSharesPayload(akses: AksesEntitas[]): ReportSharePayload[] {
  return akses.map((item) => ({ entity_id: Number(item.entityId), can_edit: item.bisaEdit }));
}
