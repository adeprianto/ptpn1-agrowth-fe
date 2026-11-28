import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/activity-logs -> GET /activity-logs (khusus Head Office, dijaga backend)
export async function GET(request: NextRequest) {
  return forward(request, "/activity-logs");
}
