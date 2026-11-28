import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/recruitments/years -> GET /recruitments/years
export async function GET(request: NextRequest) {
    return forward(request, "/recruitments/years");
}
