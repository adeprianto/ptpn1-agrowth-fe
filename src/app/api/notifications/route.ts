import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/notifications -> GET /notifications
export async function GET(request: NextRequest) {
    return forward(request, "/notifications");
}
