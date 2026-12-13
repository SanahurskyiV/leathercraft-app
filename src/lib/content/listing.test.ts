import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { generateListingFixture } from "../../../scripts/generate-listing-fixture";
import { loadAllProducts } from "./index";
import { useDemoCatalog } from "./__fixtures__/demo-catalog";
import {
  categoryPhoto,
  getHomeSelection,
  getListing,
  getPublishedCategories,
  getPublishedCategory,
  getRelated,
  HOME_SELECTION_SIZE,
  orderListing,
  publishedCategories,
  RELATED_SIZE,
  selectHome,
  selectRelated,
} from "./listing";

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
    { slug: "demo-empty", order: 2 },
    { slug: "large", order: 0 },
    { slug: "demo-hidden-only", order: 3 },
    { slug: "medium", order: 1 },
    { slug: "belts", order: 1 },
  ];
  const products = [
    { category: "large" },
    { category: "large", hidden: true },
    { category: "medium", hidden: false },
    { category: "belts" },
    { category: "demo-hidden-only", hidden: true },
    { category: "no-such-category" },
    { category: undefined },
  ];

  it("returns only categories holding a visible product, in owner order, ties by address", () => {
    expect(slugs(publishedCategories(categories, products))).toEqual(["large", "belts", "medium"]);
  });

  it("leaves out a category whose products are all hidden, an empty one and a missing one", () => {
    const published = slugs(publishedCategories(categories, products));
    expect(published).not.toContain("demo-hidden-only");
    expect(published).not.toContain("demo-empty");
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
    expect(publishedCategories(categories, [{ category: "large", hidden: true }])).toEqual([]);
  });
});

// --- Localized listings over content (T4) ------------------------------------------------------

type Img = { src: string; alt: string };
const product = (slug: string, availability: "in_stock" | "made_to_order" | "sold_out", dateAdded?: string) => ({
  slug,
  availability,
  dateAdded,
  images: [{ src: `/images/products/${slug}-1.jpg`, alt: `${slug} photo` }] as Img[],
});

describe("selectHome (AC-02, AC-13)", () => {
  it("keeps the first four available products of the catalog listing: one row", () => {
    const listing = [
      ...Array.from({ length: 10 }, (_, i) => product(`p${i}`, i % 2 ? "in_stock" : "made_to_order")),
      product("sold", "sold_out"),
    ];
    expect(slugs(selectHome(listing))).toEqual(["p0", "p1", "p2", "p3"]);
  });

  it("is empty when every product is sold out", () => {
    expect(selectHome([product("a", "sold_out"), product("b", "sold_out")])).toEqual([]);
  });
});

describe("selectRelated — «You may also like»", () => {
  const p = (slug: string, category: string, model?: string) => ({ slug, category, model });

  it("puts the same model in other colours first, case aside, then the rest of the category, in listing order", () => {
    const listing = [
      p("a", "small"),
      p("tote-olive", "large", "Тоут"),
      p("b", "large"),
      p("tote-red", "medium", "тоут"),
      p("c", "large", "Хобо"),
      p("tote-black", "large", "Тоут"),
    ];
    expect(slugs(selectRelated(listing[1], listing))).toEqual(["tote-red", "tote-black", "b", "c"]);
  });

  it("shows at most one row and never the product itself", () => {
    const listing = Array.from({ length: 9 }, (_, i) => p(`p${i}`, "large"));
    const related = selectRelated(listing[0], listing);
    expect(related).toHaveLength(RELATED_SIZE);
    expect(slugs(related)).not.toContain("p0");
  });

  it("without a model or other products of its category, falls back to the category or nothing", () => {
    const listing = [p("x", "large"), p("y", "large"), p("z", "small")];
    expect(slugs(selectRelated(listing[0], listing))).toEqual(["y"]);
    expect(selectRelated(listing[2], listing)).toEqual([]);
  });
});

describe("categoryPhoto — tile and preview photo (AC-04, AC-14)", () => {
  const listing = [product("first", "in_stock"), product("second", "in_stock")];
  const title = { uk: "Великі сумки", en: "Large bags" };

  it("uses the category's own photo with its description in the page's language", () => {
    const image = { src: "/images/categories/w.jpg", alt: { uk: "Гаманці на столі", en: "Wallets on a table" } };
    expect(categoryPhoto({ title, image }, listing, "en")).toEqual({ src: image.src, alt: "Wallets on a table" });
    expect(categoryPhoto({ title, image }, listing, "uk")).toEqual({ src: image.src, alt: "Гаманці на столі" });
  });

  it("falls back to the Ukrainian photo description on an English page", () => {
    const image = { src: "/images/categories/w.jpg", alt: { uk: "Гаманці на столі", en: "" } };
    expect(categoryPhoto({ title, image }, listing, "en").alt).toBe("Гаманці на столі");
  });

  it("falls back to the category name, then the Ukrainian name, without a photo description", () => {
    const image = { src: "/images/categories/w.jpg" };
    expect(categoryPhoto({ title, image }, listing, "en").alt).toBe("Large bags");
    expect(categoryPhoto({ title: { uk: "Великі сумки" }, image }, listing, "en").alt).toBe("Великі сумки");
  });

  it("uses the main photo of the first listed product, with its own description, without a category photo", () => {
    expect(categoryPhoto({ title }, listing, "en")).toEqual(listing[0].images[0]);
  });
});

describe("content getters over the owner's catalog", () => {
  it("publishes the three bag categories in owner order, each with a photo and an English name", () => {
    const uk = getPublishedCategories("uk");
    expect(slugs(uk)).toEqual(["large", "medium", "small"]);
    for (const c of uk) expect(c.photo.src).toMatch(/^\/images\/(categories|products)\//);
    const en = getPublishedCategories("en");
    expect(en.map((c) => c.title)).toEqual(["Large bags", "Medium bags", "Small bags"]);
  });

  it("lists every visible product, available ones first, the same in both languages", () => {
    const uk = getListing("uk");
    expect(uk.length).toBe(loadAllProducts().filter((p) => p.hidden !== true).length);
    const firstSold = uk.findIndex((p) => p.availability === "sold_out");
    if (firstSold >= 0) expect(uk.slice(firstSold).every((p) => p.availability === "sold_out")).toBe(true);
    expect(slugs(getListing("en"))).toEqual(slugs(uk));
  });

  it("never lists the hidden draft", () => {
    const hidden = loadAllProducts().filter((p) => p.hidden === true);
    expect(hidden.length).toBeGreaterThan(0);
    for (const h of hidden) expect(slugs(getListing("uk"))).not.toContain(h.slug);
  });
});

describe("content getters over the edge-case catalog (AC-02, AC-03, AC-04, AC-09, AC-14)", () => {
  useDemoCatalog();

  it("lists every visible product in listing order, the same in both languages", () => {
    const uk = slugs(getListing("uk"));
    expect(uk).toEqual([
      "leopard-baguette",
      "pink-box-bag",
      "demo-medium-satchel",
      "demo-weekender",
      "demo-small-crossbody",
      "demo-large-tote",
      "demo-large-shopper",
      "demo-sold-out-briefcase",
    ]);
    expect(slugs(getListing("en"))).toEqual(uk);
  });

  it("relates the same model across categories (trimmed, case aside), never a hidden one", () => {
    expect(slugs(getRelated("demo-large-tote", "uk"))).toEqual([
      "demo-medium-satchel",
      "demo-weekender",
      "demo-large-shopper",
      "demo-sold-out-briefcase",
    ]);
    expect(getRelated("demo-draft-laptop-bag", "uk")).toEqual([]);
  });

  it("lists only one category's products when asked (AC-03)", () => {
    const large = getListing("uk", "large");
    expect(large.length).toBeGreaterThan(0);
    expect(large.every((p) => p.category === "large")).toBe(true);
    expect(large.at(-1)!.availability).toBe("sold_out");
    expect(getListing("uk", "demo-hidden-only")).toEqual([]);
    expect(getListing("uk", "no-such-category")).toEqual([]);
  });

  it("publishes only categories with a visible product, each with a resolved photo", () => {
    const uk = getPublishedCategories("uk");
    expect(slugs(uk)).toEqual(["large", "medium", "small"]);
    expect(uk[0].photo.src).toBe("/images/categories/demo-large-bags.jpg");
    expect(uk[1].photo).toEqual({
      src: "/images/products/leopard-baguette-1.jpg",
      alt: "Леопардова сумка-багет на білому ліжку",
    });
    // no published category carries a description for now (owner, 2026-12-10)
    expect(uk.map((c) => c.description)).toEqual([undefined, undefined, undefined]);
  });

  it("shows the Ukrainian category name on English pages when the English one is empty (AC-14)", () => {
    const en = getPublishedCategories("en");
    expect(en.map((c) => c.title)).toEqual(["Large bags", "Середні сумки", "Small bags"]);
    expect(en[0].photo.alt).toBe("A large cognac tote bag");
  });

  it("finds a published category by address, never an unpublished or unknown one (AC-09)", () => {
    expect(getPublishedCategory("medium", "en")?.title).toBe("Середні сумки");
    for (const slug of ["demo-hidden-only", "demo-empty", "no-such-category"]) {
      expect(getPublishedCategory(slug, "uk")).toBeUndefined();
    }
  });

  it("selects the available products for the home page, never a sold-out one", () => {
    const selection = getHomeSelection("en");
    expect(selection.length).toBeGreaterThan(0);
    expect(selection.length).toBeLessThanOrEqual(HOME_SELECTION_SIZE);
    expect(selection.every((p) => p.availability !== "sold_out")).toBe(true);
    expect(slugs(selection)).toEqual(
      slugs(getListing("en"))
        .filter((s) => s !== "demo-sold-out-briefcase")
        .slice(0, HOME_SELECTION_SIZE),
    );
  });

  it("never returns a hidden product or an unpublished category from any public function", () => {
    const hidden = loadAllProducts()
      .filter((p) => p.hidden === true)
      .map((p) => p.slug);
    expect(hidden.length).toBeGreaterThan(0);
    for (const locale of ["uk", "en"] as const) {
      const seen = [
        ...getListing(locale),
        ...getHomeSelection(locale),
        ...getPublishedCategories(locale).flatMap((c) => getListing(locale, c.slug)),
      ].map((p) => p.slug);
      for (const h of hidden) expect(seen).not.toContain(h);
      const photos = getPublishedCategories(locale).map((c) => c.photo.src);
      expect(photos).not.toContain("/images/categories/demo-mini-bags.jpg");
    }
  });
});

// --- Order stability (spec §6) over the real content and the ADR-0005 fixture -----------------

describe("order stability (spec §6)", () => {
  const listings = () =>
    (["uk", "en"] as const).map((locale) => ({
      catalog: getListing(locale).map((p) => p.slug),
      categories: getPublishedCategories(locale).map((c) => c.slug),
      perCategory: getPublishedCategories(locale).map((c) => getListing(locale, c.slug).map((p) => p.slug)),
      home: getHomeSelection(locale).map((p) => p.slug),
    }));

  const expectStable = () => {
    const [uk, en] = listings();
    expect(en).toEqual(uk);
    expect(listings()).toEqual([uk, en]);
    return uk;
  };

  it("gives the same orders twice and in both languages over the real content", () => {
    expectStable();
  });

  it(
    "gives the same orders twice and in both languages over the 200-product fixture (CONTENT_DIR)",
    { timeout: 60_000 },
    () => {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "listing-order-"));
      const before = process.env.CONTENT_DIR;
      try {
        generateListingFixture({ root: path.join(tmp, "content"), publicDir: path.join(tmp, "public") });
        process.env.CONTENT_DIR = path.join(tmp, "content");
        const uk = expectStable();
        expect(uk.catalog).toHaveLength(200);
        expect(uk.categories).toHaveLength(3);
        expect(uk.home).toHaveLength(HOME_SELECTION_SIZE);
      } finally {
        if (before === undefined) delete process.env.CONTENT_DIR;
        else process.env.CONTENT_DIR = before;
        fs.rmSync(tmp, { recursive: true, force: true });
      }
      expect(getListing("uk").length).toBeLessThan(200);
    },
  );
});
