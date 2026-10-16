import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/unregistered-participants -> GET /unregistered-participants
export async function GET(request: NextRequest) {
    return forward(request, "/unregistered-participants");
}
