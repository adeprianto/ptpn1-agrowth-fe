import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// PUT /api/competency-groups/{id} -> PUT /competency-groups/{id}
export async function PUT(request: NextRequest, { params }: Context) {
  const { id } = await params;
  return forward(request, `/competency-groups/${id}`);
}

// DELETE /api/competency-groups/{id} -> DELETE /competency-groups/{id}
export async function DELETE(request: NextRequest, { params }: Context) {
  const { id } = await params;
  return forward(request, `/competency-groups/${id}`);
}
