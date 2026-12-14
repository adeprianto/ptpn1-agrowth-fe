import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ year: string; entity: string }> };

// PUT /api/rkap/budget-periods/{year}/extensions/{entity} -> sama di backend (buat / ganti perpanjangan)
export async function PUT(request: NextRequest, { params }: Context) {
  const { year, entity } = await params;
  return forward(request, `/rkap/budget-periods/${year}/extensions/${entity}`);
}

// DELETE /api/rkap/budget-periods/{year}/extensions/{entity} -> cabut perpanjangan
export async function DELETE(request: NextRequest, { params }: Context) {
  const { year, entity } = await params;
  return forward(request, `/rkap/budget-periods/${year}/extensions/${entity}`);
}
