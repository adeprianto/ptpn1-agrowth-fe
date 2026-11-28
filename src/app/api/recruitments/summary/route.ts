import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/recruitments/summary -> GET /recruitments/summary
export async function GET(request: NextRequest) {
    return forward(request, "/recruitments/summary");
}
