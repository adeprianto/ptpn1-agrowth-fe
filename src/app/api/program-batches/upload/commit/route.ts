import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// POST /api/program-batches/upload/commit -> POST /program-batches/upload/commit
export async function POST(request: NextRequest) {
    return forward(request, "/program-batches/upload/commit");
}
