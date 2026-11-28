import { NextRequest, NextResponse } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// GET /api/activity-logs/{id} -> GET /activity-logs/{id} (khusus Head Office, dijaga backend)
export async function GET(request: NextRequest, { params }: Context) {
  const { id } = await params;

  // id disisipkan ke path backend, jadi hanya angka yang diteruskan
  if (!/^\d+$/.test(id)) {
    return NextResponse.json(
      { success: false, message: "Log tidak ditemukan." },
      { status: 404 },
    );
  }

  return forward(request, `/activity-logs/${id}`);
}
