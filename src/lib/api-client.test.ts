import { describe, expect, it } from "vitest";
import { rejectUnsafeEndpoint } from "./api-client";

describe("rejectUnsafeEndpoint", () => {
  it.each(["/me", "/employees", "/employees/5", "/onboarding/batches/12/ckl-costs", "/program-batches/upload/commit"])(
    "lets %j through",
    (endpoint) => {
      expect(rejectUnsafeEndpoint(endpoint)).toBeNull();
    },
  );

  // `[id]` sudah di-decode Next: "..%2Fauth-logs" tiba sebagai "../auth-logs"
  it.each([
    "/employees/../auth-logs",
    "/employees/..",
    "/employees/.",
    "/employees/%2e%2e",
    "/employees/5\\..\\auth-logs",
    "/employees/5?per_page=99999",
    "/employees/5#x",
    "/employees//5",
    "employees/5",
  ])("rejects %j with 400", (endpoint) => {
    expect(rejectUnsafeEndpoint(endpoint)?.status).toBe(400);
  });
});
