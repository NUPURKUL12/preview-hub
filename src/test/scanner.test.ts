import { describe, expect, it } from "vitest";
import { extractStrings, riskScore, scanCode } from "@/lib/scanner";

describe("scanner", () => {
  it("flags an AWS key as critical", () => {
    const f = scanCode('const k = "AKIAABCDEFGHIJKLMNOP";');
    expect(f[0]?.severity).toBe("critical");
  });
  it("flags string-built SQL on the right line", () => {
    const f = scanCode('ok()\ndb.query("SELECT * FROM users WHERE id=" + id)');
    expect(f.find((x) => x.ruleId === "sql-injection")?.line).toBe(2);
  });
  it("clean code scores 100, findings lower the score", () => {
    expect(riskScore(scanCode("const a = 1;"))).toBe(100);
    expect(riskScore(scanCode("eval(x)"))).toBe(80);
  });
  it("finds a key hidden inside binary data", () => {
    const bytes = new Uint8Array([0, 1, ...new TextEncoder().encode("AKIAABCDEFGHIJKLMNOP"), 0, 2]);
    expect(scanCode(extractStrings(bytes))[0]?.ruleId).toBe("aws-key");
  });
});
