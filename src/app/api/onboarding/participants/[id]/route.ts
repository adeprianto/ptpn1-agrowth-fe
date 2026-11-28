import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// GET /api/onboarding/participants/{id} -> GET /onboarding/participants/{id}
export async function GET(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/onboarding/participants/${id}`);
}

// PUT /api/onboarding/participants/{id} -> PUT /onboarding/participants/{id}
export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/onboarding/participants/${id}`);
}

// DELETE /api/onboarding/participants/{id} -> DELETE /onboarding/participants/{id}
export async function DELETE(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/onboarding/participants/${id}`);
}
