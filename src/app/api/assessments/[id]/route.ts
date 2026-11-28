import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// GET /api/assessments/{id} -> GET /assessments/{id}
export async function GET(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/assessments/${id}`);
}

// PUT /api/assessments/{id} -> PUT /assessments/{id}
export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/assessments/${id}`);
}

// DELETE /api/assessments/{id} -> DELETE /assessments/{id}
export async function DELETE(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/assessments/${id}`);
}
