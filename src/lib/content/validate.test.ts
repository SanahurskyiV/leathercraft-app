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
