import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/rkap/realization-report -> GET /rkap/realization-report
// Realisasi RKAP per kategori, sumber, dan level BOD.
export async function GET(request: NextRequest) {
    return forward(request, "/rkap/realization-report");
}
