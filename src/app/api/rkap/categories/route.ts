import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/rkap/categories -> GET /rkap/categories
// Kategori RKAP; `?input_mode=training_selected` untuk dropdown form laporan PSDM.
export async function GET(request: NextRequest) {
    return forward(request, "/rkap/categories");
}
