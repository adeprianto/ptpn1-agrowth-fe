import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// POST /api/notifications/{id}/read -> POST /notifications/{id}/read
export async function POST(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/notifications/${id}/read`);
}
