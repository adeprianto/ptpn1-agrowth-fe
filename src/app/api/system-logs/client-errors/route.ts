import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// POST /api/system-logs/client-errors -> POST /system-logs/client-errors
// laporan halaman crash dari error.tsx / global-error.tsx (butuh login, di-throttle backend)
export async function POST(request: NextRequest) {
  return forward(request, "/system-logs/client-errors");
}
