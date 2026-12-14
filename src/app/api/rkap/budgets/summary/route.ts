import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/rkap/budgets/summary?year= -> GET /rkap/budgets/summary
// Konsolidasi anggaran semua entity (Head Office saja).
export async function GET(request: NextRequest) {
  return forward(request, "/rkap/budgets/summary");
}
