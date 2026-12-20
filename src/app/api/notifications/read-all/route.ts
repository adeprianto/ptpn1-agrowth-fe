import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// POST /api/notifications/read-all -> POST /notifications/read-all
export async function POST(request: NextRequest) {
    return forward(request, "/notifications/read-all");
}
