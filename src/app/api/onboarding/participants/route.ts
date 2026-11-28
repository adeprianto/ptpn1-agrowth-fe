import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/onboarding/participants -> GET /onboarding/participants
export async function GET(request: NextRequest) {
    return forward(request, "/onboarding/participants");
}

// POST /api/onboarding/participants -> POST /onboarding/participants
export async function POST(request: NextRequest) {
    return forward(request, "/onboarding/participants");
}
