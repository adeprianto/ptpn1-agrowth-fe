import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

// GET /api/employees/form-options -> GET /employees/form-options
export async function GET(request: NextRequest) {
    return forward(request, "/employees/form-options");
}
