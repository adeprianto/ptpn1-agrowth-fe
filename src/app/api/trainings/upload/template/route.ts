import { NextRequest } from "next/server";
import { forwardFile } from "@/lib/api-client";

// GET /api/trainings/upload/template -> file Excel template upload Program Pembelajaran
export async function GET(request: NextRequest) {
    return forwardFile(request, "/trainings/upload/template");
}
