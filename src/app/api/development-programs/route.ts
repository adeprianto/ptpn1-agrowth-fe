import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/development-programs -> GET /development-programs
// Daftar program PLDP beserta ringkasan angkatan, peserta, dan biaya.
export async function GET(request: NextRequest) {
    return forward(request, "/development-programs");
}
