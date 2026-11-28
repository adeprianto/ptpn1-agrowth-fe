import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// PUT /api/recruitments/{id}/stages/reorder -> PUT /recruitments/{id}/stages/reorder
export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/recruitments/${id}/stages/reorder`);
}
