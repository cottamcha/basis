import { describe, it, expect } from "vitest";
import { resolveSite } from "../lib/site";

describe("public links", () => {
  it("prefers the canonical setting over deployment and runtime origins", () => {
    expect(
      resolveSite(
        "https://Owner.example/",
        "host.example",
        "https://browser.example",
      ),
    ).toBe("https://owner.example");
    expect(
      resolveSite(undefined, "host.example", "https://browser.example"),
    ).toBe("https://host.example");
    expect(resolveSite("", undefined, "https://browser.example")).toBe(
      "https://browser.example",
    );
  });
  it.each([
    "",
    "localhost",
    "http://localhost:3000",
    "https://app.localhost:3000",
    "https://127.1",
    "https://[::1]",
    "https://192.168.0.1",
    "javascript:alert(1)",
    "https://user@domain.example",
    "https://domain.example/path",
    "https://domain.example/?x=3",
  ])("rejects invalid or local origins (%s)", (value) => {
    expect(resolveSite(value, "localhost", value)).toBe(
      "https://basis-puce.vercel.app",
    );
  });
});
