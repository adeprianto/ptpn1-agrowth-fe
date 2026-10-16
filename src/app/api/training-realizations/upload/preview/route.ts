import { NextRequest } from "next/server";
import { forwardFormData } from "@/lib/api-client";

// POST /api/training-realizations/upload/preview (multipart: file, rkap_category)
export async function POST(request: NextRequest) {
    return forwardFormData(request, "/training-realizations/upload/preview");
}
