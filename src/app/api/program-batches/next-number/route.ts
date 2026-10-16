import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/program-batches/next-number -> GET /program-batches/next-number
// Nomor angkatan berikutnya untuk program (dan bidang) yang dipilih di form.
export async function GET(request: NextRequest) {
    return forward(request, "/program-batches/next-number");
}
