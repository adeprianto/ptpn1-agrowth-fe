import { NextRequest } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// POST /api/culture-activities/{id}/entity-reports -> POST /culture-activities/{id}/entity-reports
// Laporan satu entity (Head Office / Regional) untuk kegiatan ini.
export async function POST(request: NextRequest, { params }: Context) {
    const { id } = await params;
    return forward(request, `/culture-activities/${id}/entity-reports`);
}
