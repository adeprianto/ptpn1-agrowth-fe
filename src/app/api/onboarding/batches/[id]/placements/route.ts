import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// GET /api/onboarding/batches/{id}/placements -> GET /onboarding/batches/{id}/placements
export async function GET(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/onboarding/batches/${id}/placements`);
}

// PUT /api/onboarding/batches/{id}/placements -> PUT /onboarding/batches/{id}/placements
export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/onboarding/batches/${id}/placements`);
}
