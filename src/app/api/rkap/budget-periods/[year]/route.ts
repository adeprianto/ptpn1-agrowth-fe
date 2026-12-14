import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ year: string }> };

// GET /api/rkap/budget-periods/{year} -> GET /rkap/budget-periods/{year}
export async function GET(request: NextRequest, { params }: Context) {
  const { year } = await params;
  return forward(request, `/rkap/budget-periods/${year}`);
}

// PUT /api/rkap/budget-periods/{year} -> PUT /rkap/budget-periods/{year}
export async function PUT(request: NextRequest, { params }: Context) {
  const { year } = await params;
  return forward(request, `/rkap/budget-periods/${year}`);
}
