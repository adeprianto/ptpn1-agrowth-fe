import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/assessments/options -> GET /assessments/options
export async function GET(request: NextRequest) {
    return forward(request, "/assessments/options");
}
