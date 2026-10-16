import { NextRequest } from "next/server";
import { forwardFile } from "@/lib/api-client";

// GET /api/training-realizations/upload/template?rkap_category=... -> file Excel template
export async function GET(request: NextRequest) {
    return forwardFile(request, "/training-realizations/upload/template");
}
