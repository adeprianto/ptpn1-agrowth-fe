import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// GET /api/competencies/{id} -> GET /competencies/{id}
export async function GET(request: NextRequest, { params }: Context) {
  const { id } = await params;
  return forward(request, `/competencies/${id}`);
}

// PUT /api/competencies/{id} -> PUT /competencies/{id}
export async function PUT(request: NextRequest, { params }: Context) {
  const { id } = await params;
  return forward(request, `/competencies/${id}`);
}

// DELETE /api/competencies/{id} -> DELETE /competencies/{id}
export async function DELETE(request: NextRequest, { params }: Context) {
  const { id } = await params;
  return forward(request, `/competencies/${id}`);
}
