import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// PUT /api/training-realizations/{id}/own-participants -> PUT /training-realizations/{id}/own-participants
export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/training-realizations/${id}/own-participants`);
}
