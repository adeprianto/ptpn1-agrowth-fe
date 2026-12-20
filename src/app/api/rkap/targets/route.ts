import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/rkap/targets?year=&entity_id= -> GET /rkap/targets
// Target peserta & jam per level BOD satu entity + tahun.
export async function GET(request: NextRequest) {
  return forward(request, "/rkap/targets");
}

// PUT /api/rkap/targets -> PUT /rkap/targets
export async function PUT(request: NextRequest) {
  return forward(request, "/rkap/targets");
}
