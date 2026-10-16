import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/employees/random-sample -> GET /employees/random-sample
// Peserta acak per level BOD untuk laporan Program Budaya; sudah di-scope backend.
export async function GET(request: NextRequest) {
    return forward(request, "/employees/random-sample");
}
