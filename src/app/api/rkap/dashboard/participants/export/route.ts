import { NextRequest } from "next/server";
import { forwardFile } from "@/lib/api-client";

// GET /api/rkap/dashboard/participants/export?year=&level=&entity_id=&search= -> file Excel
export async function GET(request: NextRequest) {
  return forwardFile(request, "/rkap/dashboard/participants/export");
}
