import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/program-batches -> GET /program-batches
export async function GET(request: NextRequest) {
    return forward(request, "/program-batches");
}

// POST /api/program-batches -> POST /program-batches
export async function POST(request: NextRequest) {
    return forward(request, "/program-batches");
}
