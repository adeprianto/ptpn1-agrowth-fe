import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/onboarding/summary -> GET /onboarding/summary
export async function GET(request: NextRequest) {
    return forward(request, "/onboarding/summary");
}
