import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LOCALE_SEGMENT, LOCALE_SEGMENTS, localeFromSegment, routing } from "./routing";

// ADR-0004 amendment 2026-12-05: Ukrainian pages live under /ua/ (visitors read /uk/ as the
// United Kingdom), while the language code everywhere else stays "uk".

describe("locale URL segments", () => {
  it("keeps the BCP 47 language codes as the locales", () => {
    expect(routing.locales).toEqual(["uk", "en"]);
    expect(routing.defaultLocale).toBe("uk");
  });

  it("writes Ukrainian as /ua/ and English as /en/", () => {
    expect(LOCALE_SEGMENT).toEqual({ uk: "ua", en: "en" });
    expect(LOCALE_SEGMENTS).toEqual(["ua", "en"]);
    expect(routing.localePrefix).toEqual({ mode: "always", prefixes: { uk: "/ua", en: "/en" } });
  });

  it("maps a segment back to its locale and rejects the old /uk/ segment", () => {
    expect(localeFromSegment("ua")).toBe("uk");
    expect(localeFromSegment("en")).toBe("en");
    expect(localeFromSegment("uk")).toBeUndefined();
    expect(localeFromSegment("")).toBeUndefined();
  });

  it("sends the bare root to /ua/ and every old /uk/ address to its /ua/ page", () => {
    const rules = fs
      .readFileSync(path.resolve(__dirname, "../../public/_redirects"), "utf8")
      .split("\n")
      .filter((l) => l.trim() && !l.startsWith("#"))
      .map((l) => l.trim().split(/\s+/));
    expect(rules).toEqual([
      ["/", "/ua/", "302"],
      ["/uk", "/ua/", "301"],
      ["/uk/*", "/ua/:splat", "301"],
    ]);
  });
});
