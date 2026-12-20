import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/rkap/dashboard?year= -> GET /rkap/dashboard
// Data mentah dashboard: biaya, anggaran, target, peserta, dan jam.
export async function GET(request: NextRequest) {
  return forward(request, "/rkap/dashboard");
}
