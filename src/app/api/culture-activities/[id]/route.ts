import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// GET /api/culture-activities/{id} -> GET /culture-activities/{id}
export async function GET(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/culture-activities/${id}`);
}

// PUT /api/culture-activities/{id} -> PUT /culture-activities/{id}
export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/culture-activities/${id}`);
}

// DELETE /api/culture-activities/{id} -> DELETE /culture-activities/{id}
export async function DELETE(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/culture-activities/${id}`);
}
