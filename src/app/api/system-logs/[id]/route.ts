import { NextRequest, NextResponse } from "next/server";
import { forward } from "@/lib/api-client";

type Context = { params: Promise<{ id: string }> };

// GET /api/system-logs/{id} -> GET /system-logs/{id} (khusus Head Office, dijaga backend)
export async function GET(request: NextRequest, { params }: Context) {
  const { id } = await params;

  // id disisipkan ke path backend, jadi hanya angka yang diteruskan
  if (!/^\d+$/.test(id)) {
    return NextResponse.json(
      { success: false, message: "Log sistem tidak ditemukan." },
      { status: 404 },
    );
  }

  return forward(request, `/system-logs/${id}`);
}
