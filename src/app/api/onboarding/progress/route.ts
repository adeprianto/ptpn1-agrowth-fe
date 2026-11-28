import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/onboarding/progress -> GET /onboarding/progress
export async function GET(request: NextRequest) {
    return forward(request, "/onboarding/progress");
}
