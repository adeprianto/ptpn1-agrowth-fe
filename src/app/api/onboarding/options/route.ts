import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/onboarding/options -> GET /onboarding/options
export async function GET(request: NextRequest) {
    return forward(request, "/onboarding/options");
}
