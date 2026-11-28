import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/employees -> GET /employees
export async function GET(request: NextRequest) {
    return forward(request, "/employees");
}

// POST /api/employees -> POST /employees (tambah manual / daftarkan peserta belum terdaftar)
export async function POST(request: NextRequest) {
    return forward(request, "/employees");
}
