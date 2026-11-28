import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/assessments -> GET /assessments
export async function GET(request: NextRequest) {
    return forward(request, "/assessments");
}

// POST /api/assessments -> POST /assessments
export async function POST(request: NextRequest) {
    return forward(request, "/assessments");
}
