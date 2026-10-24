import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/trainings/next-code -> GET /trainings/next-code
// Pratinjau kode program untuk form tambah, mis. SERT-HC-294.
export async function GET(request: NextRequest) {
    return forward(request, "/trainings/next-code");
}
