import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// GET /api/program-batches/{id} -> GET /program-batches/{id}
export async function GET(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/program-batches/${id}`);
}

// PUT /api/program-batches/{id} -> PUT /program-batches/{id}
export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/program-batches/${id}`);
}

// DELETE /api/program-batches/{id} -> DELETE /program-batches/{id}
export async function DELETE(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/program-batches/${id}`);
}
