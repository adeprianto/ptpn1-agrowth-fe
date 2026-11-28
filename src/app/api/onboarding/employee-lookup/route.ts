import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/onboarding/employee-lookup -> GET /onboarding/employee-lookup
export async function GET(request: NextRequest) {
    return forward(request, "/onboarding/employee-lookup");
}
