import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// GET /api/onboarding/batches/{id}/ckl-costs -> GET /onboarding/batches/{id}/ckl-costs
export async function GET(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/onboarding/batches/${id}/ckl-costs`);
}

// PUT /api/onboarding/batches/{id}/ckl-costs -> PUT /onboarding/batches/{id}/ckl-costs
export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/onboarding/batches/${id}/ckl-costs`);
}
