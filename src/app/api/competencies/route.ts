import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/competencies -> GET /competencies
export async function GET(request: NextRequest) {
  return forward(request, "/competencies");
}

// POST /api/competencies -> POST /competencies
export async function POST(request: NextRequest) {
  return forward(request, "/competencies");
}
