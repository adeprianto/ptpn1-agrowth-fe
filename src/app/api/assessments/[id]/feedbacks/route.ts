import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// POST /api/assessments/{id}/feedbacks -> POST /assessments/{id}/feedbacks
export async function POST(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/assessments/${id}/feedbacks`);
}
