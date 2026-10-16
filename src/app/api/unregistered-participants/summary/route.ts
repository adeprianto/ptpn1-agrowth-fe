import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/unregistered-participants/summary -> GET /unregistered-participants/summary
export async function GET(request: NextRequest) {
    return forward(request, "/unregistered-participants/summary");
}
