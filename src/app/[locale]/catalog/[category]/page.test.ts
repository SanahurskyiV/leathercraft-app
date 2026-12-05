import { describe, expect, it } from "vitest";
import { getListing } from "@/lib/content";
import { dynamicParams, generateStaticParams } from "./page";

// Category pages exist only for published categories (spec §5 Category page; ADR-0002; AC-03, AC-09).

describe("category page route", () => {
  it("is generated only for published categories, in both locales", () => {
    for (const locale of ["uk", "en"]) {
      expect(generateStaticParams({ params: { locale } })).toEqual([
        { category: "wallets" },
        { category: "card-holders" },
      ]);
    }
    expect(dynamicParams).toBe(false);
  });

  it("never generates an empty or hidden-only category (AC-09)", () => {
    const slugs = generateStaticParams({ params: { locale: "uk" } }).map((p) => p.category);
    for (const slug of ["mini-bags", "shoppers", "glasses-cases"]) expect(slugs).not.toContain(slug);
  });

  it("lists only that category's products, available first (AC-03)", () => {
    const wallets = getListing("uk", "wallets");
    expect(wallets.every((p) => p.category === "wallets")).toBe(true);
    const firstSold = wallets.findIndex((p) => p.availability === "sold_out");
    expect(firstSold).toBeGreaterThan(0);
    expect(wallets.slice(firstSold).every((p) => p.availability === "sold_out")).toBe(true);
  });
});
