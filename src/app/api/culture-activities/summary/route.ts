import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/culture-activities/summary -> GET /culture-activities/summary
export async function GET(request: NextRequest) {
    return forward(request, "/culture-activities/summary");
}
