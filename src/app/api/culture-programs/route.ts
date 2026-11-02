import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/culture-programs -> GET /culture-programs
// Program budaya semua tahun beserta jumlah kegiatannya (sudah dibatasi cakupan akun).
export async function GET(request: NextRequest) {
    return forward(request, "/culture-programs");
}

// POST /api/culture-programs -> POST /culture-programs (hanya Head Office)
export async function POST(request: NextRequest) {
    return forward(request, "/culture-programs");
}
