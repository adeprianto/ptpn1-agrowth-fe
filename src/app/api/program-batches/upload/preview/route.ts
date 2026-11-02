import { NextRequest } from "next/server";
import { forwardFormData } from "@/lib/api-client";

// POST /api/program-batches/upload/preview (multipart: file)
export async function POST(request: NextRequest) {
    return forwardFormData(request, "/program-batches/upload/preview");
}
