import { describe, expect, it } from "vitest";
import { orderListing, publishedCategories } from "./listing";

type Item = { slug: string; availability?: "in_stock" | "made_to_order" | "sold_out"; dateAdded?: string };

const slugs = (items: { slug: string }[]) => items.map((i) => i.slug);

/** Deterministic shuffles: reversed, rotated, interleaved. */
function permutations<T>(items: T[]): T[][] {
  const rotated = [...items.slice(1), ...items.slice(0, 1)];
  const evens = items.filter((_, i) => i % 2 === 0);
  const odds = items.filter((_, i) => i % 2 === 1);
  return [[...items].reverse(), rotated, [...odds, ...evens]];
}

describe("orderListing (AC-01, AC-05, AC-07, AC-12)", () => {
  it("puts available products first, newest date added first, then sold out (AC-01)", () => {
    const items: Item[] = [
      { slug: "sold", availability: "sold_out", dateAdded: "2026-12-04" },
      { slug: "old-stock", availability: "in_stock", dateAdded: "2026-10-01" },
      { slug: "made", availability: "made_to_order", dateAdded: "2026-11-15" },
      { slug: "new-stock", availability: "in_stock", dateAdded: "2026-12-01" },
    ];
    expect(slugs(orderListing(items))).toEqual(["new-stock", "made", "old-stock", "sold"]);
  });

  it("puts a product added today first among the available ones (AC-05)", () => {
    const items: Item[] = [
      { slug: "a", availability: "in_stock", dateAdded: "2026-11-20" },
      { slug: "today", availability: "made_to_order", dateAdded: "2026-12-05" },
      { slug: "b", availability: "in_stock", dateAdded: "2026-11-28" },
    ];
    expect(slugs(orderListing(items))[0]).toBe("today");
  });

  it("puts an undated available product after the dated ones and before sold out (AC-07)", () => {
    const items: Item[] = [
      { slug: "a-undated", availability: "in_stock" },
      { slug: "z-dated", availability: "in_stock", dateAdded: "2020-01-01" },
      { slug: "sold", availability: "sold_out", dateAdded: "2026-12-01" },
      { slug: "m-dated", availability: "made_to_order", dateAdded: "2026-01-01" },
    ];
    expect(slugs(orderListing(items))).toEqual(["m-dated", "z-dated", "a-undated", "sold"]);
  });

  it("moves a product turned sold out after every available product, whatever its date (AC-12)", () => {
    const before: Item[] = [
      { slug: "wallet", availability: "in_stock", dateAdded: "2026-12-04" },
      { slug: "clutch", availability: "in_stock", dateAdded: "2026-01-01" },
      { slug: "old-sold", availability: "sold_out", dateAdded: "2025-01-01" },
    ];
    expect(slugs(orderListing(before))).toEqual(["wallet", "clutch", "old-sold"]);
    const after = before.map((p) => (p.slug === "wallet" ? { ...p, availability: "sold_out" as const } : p));
    expect(slugs(orderListing(after))).toEqual(["clutch", "wallet", "old-sold"]);
  });

  it("orders ties and undated products by address, in every group", () => {
    const items: Item[] = [
      { slug: "c", availability: "in_stock", dateAdded: "2026-11-01" },
      { slug: "a", availability: "made_to_order", dateAdded: "2026-11-01" },
      { slug: "e", availability: "in_stock" },
      { slug: "d", availability: "made_to_order" },
      { slug: "y", availability: "sold_out" },
      { slug: "x", availability: "sold_out" },
      { slug: "w", availability: "sold_out", dateAdded: "2026-11-01" },
      { slug: "v", availability: "sold_out", dateAdded: "2026-11-01" },
    ];
    expect(slugs(orderListing(items))).toEqual(["a", "c", "d", "e", "v", "w", "x", "y"]);
  });

  it("gives the same order for any input order and does not mutate its input (order stability)", () => {
    const items: Item[] = [
      { slug: "p1", availability: "in_stock", dateAdded: "2026-11-01" },
      { slug: "p2", availability: "sold_out", dateAdded: "2026-12-01" },
      { slug: "p3", availability: "made_to_order" },
      { slug: "p4", availability: "in_stock", dateAdded: "2026-11-01" },
      { slug: "p5", availability: "in_stock", dateAdded: "2026-11-30" },
    ];
    const snapshot = slugs(items);
    const expected = slugs(orderListing(items));
    expect(slugs(items)).toEqual(snapshot);
    expect(expected).toEqual(["p5", "p1", "p4", "p3", "p2"]);
    for (const p of permutations(items)) expect(slugs(orderListing(p))).toEqual(expected);
    expect(slugs(orderListing(items))).toEqual(expected);
  });
});

describe("publishedCategories (AC-09)", () => {
  const categories = [
    { slug: "shoppers", order: 2 },
    { slug: "wallets", order: 0 },
    { slug: "mini-bags", order: 3 },
    { slug: "card-holders", order: 1 },
    { slug: "belts", order: 1 },
  ];
  const products = [
    { category: "wallets" },
    { category: "wallets", hidden: true },
    { category: "card-holders", hidden: false },
    { category: "belts" },
    { category: "mini-bags", hidden: true },
    { category: "no-such-category" },
    { category: undefined },
  ];

  it("returns only categories holding a visible product, in owner order, ties by address", () => {
    expect(slugs(publishedCategories(categories, products))).toEqual(["wallets", "belts", "card-holders"]);
  });

  it("leaves out a category whose products are all hidden, an empty one and a missing one", () => {
    const published = slugs(publishedCategories(categories, products));
    expect(published).not.toContain("mini-bags");
    expect(published).not.toContain("shoppers");
    expect(published).not.toContain("no-such-category");
  });

  it("gives the same result for any input order and keeps the category objects", () => {
    const expected = publishedCategories(categories, products);
    for (const c of permutations(categories)) {
      for (const p of permutations(products)) expect(publishedCategories(c, p)).toEqual(expected);
    }
    expect(expected[0]).toBe(categories[1]);
  });

  it("publishes nothing when no product is visible", () => {
    expect(publishedCategories(categories, [{ category: "wallets", hidden: true }])).toEqual([]);
  });
});
