import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/trainings/vendors -> GET /trainings/vendors
// Penyelenggara yang dipakai program di halaman itu, untuk checklist filter kolom Penyelenggara.
export async function GET(request: NextRequest) {
    return forward(request, "/trainings/vendors");
}
