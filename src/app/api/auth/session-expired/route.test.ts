import { describe, expect, it } from "vitest";
import { SESSION_COOKIE } from "@/lib/session-cookie";
import { GET } from "./route";

describe("GET /api/auth/session-expired", () => {
  it("mengalihkan ke /login dengan alamat relatif dan membuang cookie sesi", async () => {
    const response = await GET();

    expect(response.status).toBe(307);
    // relatif, supaya tetap di domain tunnel dan tidak lompat ke alamat internal server
    expect(response.headers.get("location")).toBe("/login?reason=expired");
    expect(response.headers.get("set-cookie")).toContain(`${SESSION_COOKIE}=;`);
  });
});
