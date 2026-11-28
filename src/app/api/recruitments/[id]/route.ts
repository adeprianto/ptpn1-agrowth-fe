import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// GET /api/recruitments/{id} -> GET /recruitments/{id}
export async function GET(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/recruitments/${id}`);
}

// PUT /api/recruitments/{id} -> PUT /recruitments/{id}
export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/recruitments/${id}`);
}

// DELETE /api/recruitments/{id} -> DELETE /recruitments/{id}
export async function DELETE(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/recruitments/${id}`);
}
