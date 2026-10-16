import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/culture-activities -> GET /culture-activities
export async function GET(request: NextRequest) {
    return forward(request, "/culture-activities");
}

// POST /api/culture-activities -> POST /culture-activities
export async function POST(request: NextRequest) {
    return forward(request, "/culture-activities");
}
