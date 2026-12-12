import { describe, expect, it } from "vitest";
import { getListing } from "@/lib/content";
import { useDemoCatalog } from "@/lib/content/__fixtures__/demo-catalog";
import { dynamicParams, generateStaticParams } from "./page";

// Category pages exist only for published categories (spec §5 Category page; ADR-0002; AC-03, AC-09).

describe("category page route", () => {
  it("is generated only for published categories, in both locales", () => {
    for (const locale of ["uk", "en"]) {
      expect(generateStaticParams({ params: { locale } })).toEqual([
        { category: "large" },
        { category: "medium" },
        { category: "small" },
      ]);
    }
    expect(dynamicParams).toBe(false);
  });

  it("lists only that category's products, available first (AC-03)", () => {
    // The category that holds a sold-out product (the owner moves products between categories).
    const sold = getListing("uk").find((p) => p.availability === "sold_out");
    expect(sold).toBeDefined();
    const listing = getListing("uk", sold!.category);
    expect(listing.every((p) => p.category === sold!.category)).toBe(true);
    const firstSold = listing.findIndex((p) => p.availability === "sold_out");
    expect(firstSold).toBeGreaterThan(0);
    expect(listing.slice(firstSold).every((p) => p.availability === "sold_out")).toBe(true);
  });
});

describe("category page route over the edge-case catalog", () => {
  useDemoCatalog();

  it("never generates an empty or hidden-only category (AC-09)", () => {
    const slugs = generateStaticParams({ params: { locale: "uk" } }).map((p) => p.category);
    expect(slugs).toEqual(["large", "medium", "small"]);
    for (const slug of ["demo-hidden-only", "demo-empty"]) expect(slugs).not.toContain(slug);
  });
});
