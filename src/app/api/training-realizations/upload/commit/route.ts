import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// POST /api/training-realizations/upload/commit -> POST /training-realizations/upload/commit
export async function POST(request: NextRequest) {
    return forward(request, "/training-realizations/upload/commit");
}
