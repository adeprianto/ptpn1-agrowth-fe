import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/auth-logs -> GET /auth-logs (khusus Head Office, dijaga backend)
export async function GET(request: NextRequest) {
    return forward(request, "/auth-logs");
}
