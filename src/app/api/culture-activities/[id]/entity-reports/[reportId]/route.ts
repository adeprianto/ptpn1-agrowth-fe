import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string; reportId: string }> };

// PUT /api/culture-activities/{id}/entity-reports/{reportId}
export async function PUT(request: NextRequest, { params }: Context) {
    const { id, reportId } = await params;
    return forward(request, `/culture-activities/${id}/entity-reports/${reportId}`);
}

// DELETE /api/culture-activities/{id}/entity-reports/{reportId}
export async function DELETE(request: NextRequest, { params }: Context) {
    const { id, reportId } = await params;
    return forward(request, `/culture-activities/${id}/entity-reports/${reportId}`);
}
