import { NextRequest } from "next/server";
import { forwardFile } from "@/lib/api-client";

// GET /api/rkap/budgets/upload/template?year=&entity_id= -> file Excel template anggaran
export async function GET(request: NextRequest) {
  return forwardFile(request, "/rkap/budgets/upload/template");
}
