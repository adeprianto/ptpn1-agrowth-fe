import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// PUT /api/culture-programs/{id} -> PUT /culture-programs/{id} (hanya Head Office)
export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/culture-programs/${id}`);
}

// DELETE /api/culture-programs/{id} -> DELETE /culture-programs/{id} (hanya Head Office)
export async function DELETE(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/culture-programs/${id}`);
}
