import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// GET /api/unregistered-participants/{id} -> GET /unregistered-participants/{id}
export async function GET(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/unregistered-participants/${id}`);
}

// PUT /api/unregistered-participants/{id} -> PUT /unregistered-participants/{id}
export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/unregistered-participants/${id}`);
}
