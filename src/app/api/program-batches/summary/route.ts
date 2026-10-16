import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/program-batches/summary -> GET /program-batches/summary
// Angka kartu ringkasan PLDP (angkatan, keikutsertaan, karyawan unik, biaya).
export async function GET(request: NextRequest) {
    return forward(request, "/program-batches/summary");
}
