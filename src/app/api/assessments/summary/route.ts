import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/assessments/summary -> GET /assessments/summary
export async function GET(request: NextRequest) {
    return forward(request, "/assessments/summary");
}
