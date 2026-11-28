import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/onboarding/batches -> GET /onboarding/batches
export async function GET(request: NextRequest) {
    return forward(request, "/onboarding/batches");
}

// POST /api/onboarding/batches -> POST /onboarding/batches
export async function POST(request: NextRequest) {
    return forward(request, "/onboarding/batches");
}
