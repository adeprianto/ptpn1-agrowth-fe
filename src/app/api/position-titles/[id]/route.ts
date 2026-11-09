import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// GET /api/position-titles/{id} -> GET /position-titles/{id}
export async function GET(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/position-titles/${id}`);
}

// PUT /api/position-titles/{id} -> PUT /position-titles/{id}
export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/position-titles/${id}`);
}

// DELETE /api/position-titles/{id} -> DELETE /position-titles/{id}
export async function DELETE(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/position-titles/${id}`);
}
