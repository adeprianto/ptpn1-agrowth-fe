import { NextRequest } from "next/server";
import { forwardFormData } from "@/lib/api-client";

// POST /api/rkap/budgets/upload/preview (multipart: file, year, entity_id)
export async function POST(request: NextRequest) {
  return forwardFormData(request, "/rkap/budgets/upload/preview");
}
