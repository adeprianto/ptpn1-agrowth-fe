import { describe, expect, it } from "vitest";
import { hrefWebsite } from "./penyelenggara";

describe("hrefWebsite", () => {
  it("membiarkan alamat yang sudah berskema http/https", () => {
    expect(hrefWebsite("https://lpp.co.id")).toBe("https://lpp.co.id");
    expect(hrefWebsite("HTTP://lpp.co.id/x")).toBe("HTTP://lpp.co.id/x");
  });

  it("menambahkan https:// pada alamat tanpa skema", () => {
    expect(hrefWebsite("www.lpp.co.id")).toBe("https://www.lpp.co.id");
    expect(hrefWebsite("  lpp.co.id:8080/a ")).toBe("https://lpp.co.id:8080/a");
  });

  it("tidak membuat tautan untuk isian kosong atau skema berbahaya", () => {
    expect(hrefWebsite(null)).toBeNull();
    expect(hrefWebsite("   ")).toBeNull();
    expect(hrefWebsite("javascript:alert(1)")).toBeNull();
  });
});
