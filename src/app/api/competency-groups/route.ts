import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/competency-groups -> GET /competency-groups
export async function GET(request: NextRequest) {
  return forward(request, "/competency-groups");
}

// POST /api/competency-groups -> POST /competency-groups
export async function POST(request: NextRequest) {
  return forward(request, "/competency-groups");
}
