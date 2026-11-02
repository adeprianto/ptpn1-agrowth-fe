import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// POST /api/trainings/upload/commit -> POST /trainings/upload/commit
export async function POST(request: NextRequest) {
    return forward(request, "/trainings/upload/commit");
}
