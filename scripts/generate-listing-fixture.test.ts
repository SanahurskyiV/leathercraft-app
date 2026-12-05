import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { parseRawFile } from "../src/lib/content/index";
import { categorySchema, productSchema, siteSettingsSchema } from "../src/lib/content/schema";
import { checkCatalogFiles } from "../src/lib/content/validate";
import { FIXTURE_PHOTO_PREFIX, generateListingFixture } from "./generate-listing-fixture";

// ADR-0005: a generated 200-product catalog for the listing budgets job, never committed.

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "listing-fixture-"));
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

const root = path.join(tmp, "content");
const publicDir = path.join(tmp, "public");
const result = generateListingFixture({ root, publicDir });
const read = (dir: string) =>
  fs
    .readdirSync(path.join(root, dir))
    .sort()
    .map((f) => parseRawFile(f, fs.readFileSync(path.join(root, dir, f), "utf8")));

describe("generateListingFixture", () => {
  it("writes 200 visible products across three categories, valid against the visible schema", () => {
    const products = read("products");
    expect(products).toHaveLength(200);
    expect(result.products).toBe(200);
    const parsed = products.map(({ data }) => productSchema.parse(data));
    expect(parsed.every((p) => p.hidden !== true)).toBe(true);
    expect(new Set(parsed.map((p) => p.category)).size).toBe(3);
    const categories = read("categories").map(({ data }) => categorySchema.parse(data));
    expect(categories).toHaveLength(3);
    expect(
      siteSettingsSchema.safeParse(JSON.parse(fs.readFileSync(path.join(root, "site.json"), "utf8"))).success,
    ).toBe(true);
  });

  it("mixes availability and dates, never in the future", () => {
    const parsed = read("products").map(({ data }) => productSchema.parse(data));
    expect(new Set(parsed.map((p) => p.availability))).toEqual(new Set(["in_stock", "made_to_order", "sold_out"]));
    expect(parsed.some((p) => p.dateAdded === undefined)).toBe(true);
    expect(new Set(parsed.map((p) => p.dateAdded)).size).toBeGreaterThan(50);
  });

  it("gives every product its own distinctly named photo, copied into the public folder", () => {
    const parsed = read("products").map(({ data }) => productSchema.parse(data));
    const srcs = parsed.map((p) => p.images[0].src);
    expect(new Set(srcs).size).toBe(200);
    for (const src of srcs) {
      expect(path.basename(src).startsWith(FIXTURE_PHOTO_PREFIX)).toBe(true);
      expect(fs.existsSync(path.join(publicDir, src))).toBe(true);
    }
  });

  it("passes the publication gate's content rules", () => {
    expect(
      checkCatalogFiles({
        products: read("products"),
        categoryFiles: read("categories"),
        site: parseRawFile("site.json", fs.readFileSync(path.join(root, "site.json"), "utf8")),
      }),
    ).toEqual([]);
  });

  it("is deterministic: a second run writes the same files", () => {
    const again = path.join(tmp, "again");
    generateListingFixture({ root: again, publicDir: path.join(tmp, "public2") });
    for (const dir of ["products", "categories"]) {
      for (const f of fs.readdirSync(path.join(root, dir))) {
        expect(fs.readFileSync(path.join(again, dir, f), "utf8")).toBe(
          fs.readFileSync(path.join(root, dir, f), "utf8"),
        );
      }
    }
  });
});
