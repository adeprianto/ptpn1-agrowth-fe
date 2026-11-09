import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/job-groups -> GET /job-groups
export async function GET(request: NextRequest) {
    return forward(request, "/job-groups");
}
