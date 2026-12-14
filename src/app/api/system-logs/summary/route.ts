import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/system-logs/summary -> GET /system-logs/summary (khusus Head Office, dijaga backend)
export async function GET(request: NextRequest) {
  return forward(request, "/system-logs/summary");
}
