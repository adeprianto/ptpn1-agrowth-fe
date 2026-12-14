import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/rkap/budgets?year=&entity_id= -> GET /rkap/budgets
// Anggaran RKAP satu entity + tahun, per kategori × bulan × LPP / Non-LPP.
export async function GET(request: NextRequest) {
  return forward(request, "/rkap/budgets");
}

// PUT /api/rkap/budgets -> PUT /rkap/budgets
export async function PUT(request: NextRequest) {
  return forward(request, "/rkap/budgets");
}
