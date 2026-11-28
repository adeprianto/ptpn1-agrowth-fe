import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// GET /api/onboarding/batches/{id} -> GET /onboarding/batches/{id}
export async function GET(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/onboarding/batches/${id}`);
}

// PUT /api/onboarding/batches/{id} -> PUT /onboarding/batches/{id}
export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/onboarding/batches/${id}`);
}

// DELETE /api/onboarding/batches/{id} -> DELETE /onboarding/batches/{id}
export async function DELETE(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/onboarding/batches/${id}`);
}
