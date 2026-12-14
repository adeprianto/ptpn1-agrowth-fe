import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string; feedbackId: string }> };

// PUT|DELETE /api/assessments/{id}/feedbacks/{feedbackId} -> /assessments/{id}/feedbacks/{feedbackId}
export async function PUT(request: NextRequest, { params }: Context) {
    const { id, feedbackId } = await params;
    return forward(request, `/assessments/${id}/feedbacks/${feedbackId}`);
}

export async function DELETE(request: NextRequest, { params }: Context) {
    const { id, feedbackId } = await params;
    return forward(request, `/assessments/${id}/feedbacks/${feedbackId}`);
}
