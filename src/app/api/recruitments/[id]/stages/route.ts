import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// POST /api/recruitments/{id}/stages -> POST /recruitments/{id}/stages
export async function POST(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/recruitments/${id}/stages`);
}
