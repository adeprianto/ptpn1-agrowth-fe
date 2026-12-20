import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// PUT /api/program-batches/{id}/own-participants -> PUT /program-batches/{id}/own-participants
export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/program-batches/${id}/own-participants`);
}
