import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string; stageId: string }> };

// PUT /api/recruitments/{id}/stages/{stage} -> PUT /recruitments/{id}/stages/{stage}
export async function PUT(request: NextRequest, { params }: Context) {
    const { id, stageId } = await params;
    return forward(request, `/recruitments/${id}/stages/${stageId}`);
}

// DELETE /api/recruitments/{id}/stages/{stage} -> DELETE /recruitments/{id}/stages/{stage}
export async function DELETE(request: NextRequest, { params }: Context) {
    const { id, stageId } = await params;
    return forward(request, `/recruitments/${id}/stages/${stageId}`);
}
