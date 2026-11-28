import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// PUT /api/assessments/{id}/participants -> PUT /assessments/{id}/participants
export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/assessments/${id}/participants`);
}
