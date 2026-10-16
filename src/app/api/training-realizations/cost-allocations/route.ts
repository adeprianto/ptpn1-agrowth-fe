import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/training-realizations/cost-allocations -> GET /training-realizations/cost-allocations
// Pilihan Alokasi Biaya: Head Office dan seluruh Regional.
export async function GET(request: NextRequest) {
    return forward(request, "/training-realizations/cost-allocations");
}
