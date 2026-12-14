import { forward } from "@/lib/api-client";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  return forward(request, "/recruitments/options");
}
