import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { RawFile } from "./index";
import { checkCatalog, validateCatalog, type Reason } from "./validate";

const fixture = (name: string, file = name): RawFile => ({
  file,
  data: JSON.parse(fs.readFileSync(path.join(__dirname, "__fixtures__", name), "utf8")) as unknown,
});

const categories = ["wallets"];
const fields = (reasons: Reason[]) => reasons.map((r) => `${r.product}:${r.field}`).sort();

describe("publication rules → reasons", () => {
  it("AC-03: names the product and every wrong field of a broken visible product", () => {
    const reasons = checkCatalog({ products: [fixture("broken-product.json")], categories });
    expect(fields(reasons)).toEqual(
      expect.arrayContaining([
        "broken-product:slug",
        "broken-product:title",
        "broken-product:description",
        "broken-product:price",
        "broken-product:availability",
        "broken-product:images",
      ]),
    );
    for (const r of reasons) expect(r.message).toMatch(/[а-яіїєґ]/i);
  });

  it("AC-03: a fractional or zero price is a reason on «ціна»", () => {
    for (const price of [1800.5, 0]) {
      const p = fixture("in-stock-with-lead-time.json");
      p.data = { ...(p.data as object), price };
      const reasons = checkCatalog({ products: [p], categories });
      expect(fields(reasons)).toEqual(["in-stock-with-lead-time:price"]);
      expect(reasons[0].message).toMatch(/ціна/i);
    }
  });

  it("AC-04: a visible product with no photos needs at least one photo", () => {
    const reasons = checkCatalog({ products: [fixture("visible-no-photos.json")], categories });
    expect(fields(reasons)).toEqual(["visible-no-photos:images"]);
    expect(reasons[0].message).toMatch(/фото/i);
  });

  it("AC-08: a made-to-order product must state how many days it takes", () => {
    const reasons = checkCatalog({ products: [fixture("made-to-order-no-lead-time.json")], categories });
    expect(fields(reasons)).toEqual(["made-to-order-no-lead-time:leadTimeDays"]);
    expect(reasons[0].message).toMatch(/дн/i);
  });

  it("AC-08: the lead-time reason is reported alongside other reasons", () => {
    const p = fixture("made-to-order-no-lead-time.json");
    p.data = { ...(p.data as object), images: [] };
    expect(fields(checkCatalog({ products: [p], categories }))).toEqual([
      "made-to-order-no-lead-time:images",
      "made-to-order-no-lead-time:leadTimeDays",
    ]);
  });

  it("an in-stock product with a lead time yields no reason (ignored)", () => {
    expect(checkCatalog({ products: [fixture("in-stock-with-lead-time.json")], categories })).toEqual([]);
  });

  it("AC-09: names the product that points to a missing category", () => {
    const reasons = checkCatalog({ products: [fixture("unknown-category.json")], categories });
    expect(fields(reasons)).toEqual(["unknown-category:category"]);
    expect(reasons[0].message).toContain("belts");
  });

  it("names a product whose slug field differs from its file name", () => {
    const reasons = checkCatalog({
      products: [fixture("in-stock-with-lead-time.json", "renamed-file.json")],
      categories,
    });
    expect(fields(reasons)).toEqual(["renamed-file:slug"]);
  });

  it("AC-14: a hidden incomplete product yields no reason", () => {
    expect(checkCatalog({ products: [fixture("hidden-incomplete.json")], categories })).toEqual([]);
  });

  it("AC-14: the same product made visible while incomplete is checked like any other", () => {
    const p = fixture("hidden-incomplete.json");
    p.data = { ...(p.data as object), hidden: false };
    expect(fields(checkCatalog({ products: [p], categories }))).toEqual(
      expect.arrayContaining(["hidden-incomplete:price", "hidden-incomplete:images"]),
    );
  });

  it("collects every reason of several broken products together", () => {
    const reasons = checkCatalog({
      products: [fixture("visible-no-photos.json"), fixture("unknown-category.json")],
      categories,
    });
    expect(fields(reasons)).toEqual(["unknown-category:category", "visible-no-photos:images"]);
  });

  it("the demo catalog passes", () => {
    expect(validateCatalog()).toEqual([]);
  });
});

describe("site settings and category files (review F4, US-08)", () => {
  const site = (name: string) => ({ file: "site.json", data: fixture(name).data });

  it("names a bad Instagram handle in content/site.json", () => {
    const reasons = checkCatalog({ products: [], categories, site: site("site-bad-handle.json") });
    expect(fields(reasons)).toEqual(["site:instagramHandle"]);
    expect(reasons[0].message).toMatch(/Instagram/);
  });

  it("names a blank gift-wrapping note", () => {
    const reasons = checkCatalog({
      products: [],
      categories,
      site: { file: "site.json", data: { instagramHandle: "example_brand", giftWrapping: { uk: " " } } },
    });
    expect(fields(reasons)).toEqual(["site:giftWrapping"]);
    expect(reasons[0].message).toMatch(/пакування/);
  });

  it("reports a missing site settings file", () => {
    expect(fields(checkCatalog({ products: [], categories, site: null }))).toEqual(["site:файл"]);
  });

  it("accepts valid site settings", () => {
    expect(checkCatalog({ products: [], categories, site: site("site-valid.json") })).toEqual([]);
  });

  it("names each wrong field of a broken category file, in Ukrainian", () => {
    const reasons = checkCatalog({
      products: [],
      categories: [],
      categoryFiles: [{ file: "belts.json", data: { slug: "belts", title: { en: "Belts" }, order: -1 } }],
    });
    expect(fields(reasons)).toEqual(["category:belts:order", "category:belts:title"]);
    for (const r of reasons) expect(r.message).toMatch(/[а-яіїєґ]/i);
  });

  it("a product naming a broken category file also gets the missing-category reason", () => {
    const reasons = checkCatalog({
      products: [fixture("unknown-category.json")],
      categories: [],
      categoryFiles: [{ file: "belts.json", data: { slug: "belts", title: { en: "Belts" } } }],
    });
    expect(fields(reasons)).toEqual(["category:belts:title", "unknown-category:category"]);
  });
});

describe("files that are not valid JSON (review R3)", () => {
  it("names a broken product or category file in Ukrainian instead of throwing", () => {
    const reasons = checkCatalog({
      products: [{ file: "wallet.json", data: undefined, invalidJson: true }],
      categories,
      categoryFiles: [{ file: "belts.json", data: undefined, invalidJson: true }],
    });
    expect(fields(reasons)).toEqual(["category:belts:файл", "wallet:файл"]);
    for (const r of reasons) expect(r.message).toMatch(/пошкоджен/);
  });
});
