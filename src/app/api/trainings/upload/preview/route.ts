import { NextRequest } from "next/server";
import { forwardFormData } from "@/lib/api-client";

// POST /api/trainings/upload/preview (multipart: file)
export async function POST(request: NextRequest) {
    return forwardFormData(request, "/trainings/upload/preview");
}
