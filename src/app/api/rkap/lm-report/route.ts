import { NextRequest } from "next/server";
import { forwardFile } from "@/lib/api-client";

// GET /api/rkap/lm-report?year=&budget_entity_id= -> file Excel Laporan LM
export async function GET(request: NextRequest) {
  return forwardFile(request, "/rkap/lm-report");
}
