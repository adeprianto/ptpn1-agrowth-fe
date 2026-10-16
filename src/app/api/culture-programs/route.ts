import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/culture-programs -> GET /culture-programs
// 9 program budaya beserta jumlah kegiatannya (sudah dibatasi cakupan akun).
export async function GET(request: NextRequest) {
    return forward(request, "/culture-programs");
}
