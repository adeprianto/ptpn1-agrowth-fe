import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// PUT /api/onboarding/participants/{id}/placements -> PUT /onboarding/participants/{id}/placements
export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/onboarding/participants/${id}/placements`);
}
