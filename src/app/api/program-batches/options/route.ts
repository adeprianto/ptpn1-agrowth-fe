import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/program-batches/options -> GET /program-batches/options
// Isi daftar centang filter kolom Bidang, Lokasi, dan Tahun.
export async function GET(request: NextRequest) {
    return forward(request, "/program-batches/options");
}
