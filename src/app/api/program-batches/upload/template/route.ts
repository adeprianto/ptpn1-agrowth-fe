import { NextRequest } from "next/server";
import { forwardFile } from "@/lib/api-client";

// GET /api/program-batches/upload/template -> file Excel template upload angkatan PLDP
export async function GET(request: NextRequest) {
    return forwardFile(request, "/program-batches/upload/template");
}
