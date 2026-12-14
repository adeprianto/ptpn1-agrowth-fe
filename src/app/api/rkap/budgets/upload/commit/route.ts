import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// POST /api/rkap/budgets/upload/commit -> POST /rkap/budgets/upload/commit
export async function POST(request: NextRequest) {
  return forward(request, "/rkap/budgets/upload/commit");
}
