import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/rkap/dashboard/participants?year=&level=&entity_id=&search=&page= -> GET /rkap/dashboard/participants
// Daftar orang di balik kartu peserta per level BOD.
export async function GET(request: NextRequest) {
  return forward(request, "/rkap/dashboard/participants");
}
