import { describe, expect, it } from "vitest";
import { safeCallbackUrl } from "./safe-callback-url";

const ORIGIN = "http://localhost:3000";

describe("safeCallbackUrl", () => {
  it("keeps a page of this app, with query and hash", () => {
    expect(safeCallbackUrl("/dashboard/pegawai?page=2#tabel", ORIGIN)).toBe("/dashboard/pegawai?page=2#tabel");
  });

  it("defaults to the dashboard", () => {
    expect(safeCallbackUrl(null, ORIGIN)).toBe("/dashboard");
    expect(safeCallbackUrl("", ORIGIN)).toBe("/dashboard");
  });

  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "javascript:alert(1)", "http://["])(
    "never leaves this app for %j",
    (callbackUrl) => {
      const result = safeCallbackUrl(callbackUrl, ORIGIN);
      expect(new URL(result, ORIGIN).origin).toBe(ORIGIN);
      expect(result.startsWith("/")).toBe(true);
      expect(result.startsWith("//")).toBe(false);
    },
  );
});
