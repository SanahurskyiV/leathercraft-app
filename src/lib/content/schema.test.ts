import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { load as loadYaml } from "js-yaml";
import { z } from "zod";
import { categorySchema, productBaseSchema, productSchema, siteSettingsSchema } from "./schema";
import {
  getProductBySlug,
  getProducts,
  getSiteSettings,
  loadAllProducts,
  loadCategories,
  loadProducts,
  localizeProduct,
} from "./index";

const root = process.cwd();
const fixture = (name: string): unknown =>
  JSON.parse(fs.readFileSync(path.join(__dirname, "__fixtures__", name), "utf8"));

describe("content files", () => {
  it("every category and product file validates against its schema", () => {
    expect(loadCategories().length).toBeGreaterThan(0);
    expect(loadProducts().length).toBeGreaterThan(0);
  });

  it("rejects a deliberately broken visible product fixture", () => {
    const result = productSchema.safeParse(fixture("broken-product.json"));
    expect(result.success).toBe(false);
    const paths = result.error!.issues.map((i) => i.path.join("."));
    expect(paths).toEqual(expect.arrayContaining(["slug", "title.uk", "description.uk", "price", "availability"]));
  });

  it("falls back to Ukrainian when the English text is missing", () => {
    const uk = getProductBySlug("demo-bifold-wallet", "uk");
    const en = getProductBySlug("demo-bifold-wallet", "en");
    expect(uk?.title).toBeTruthy();
    expect(en?.title).toBeTruthy();
    expect(getProductBySlug("no-such-product", "uk")).toBeUndefined();
  });

  it("reads the site settings for both locales", () => {
    const uk = getSiteSettings("uk");
    const en = getSiteSettings("en");
    expect(uk.instagramHandle).toMatch(/^[A-Za-z0-9._]{1,30}$/);
    expect(uk.giftWrapping).toBeTruthy();
    expect(en.giftWrapping).toBeTruthy();
  });
});

describe("hidden products (AC-05, AC-14)", () => {
  it("a hidden incomplete draft passes the base schema", () => {
    expect(productBaseSchema.safeParse(fixture("hidden-incomplete.json")).success).toBe(true);
  });

  it("a hidden incomplete draft fails the visible schema once it is made visible", () => {
    const draft = { ...(fixture("hidden-incomplete.json") as object), hidden: false };
    const result = productSchema.safeParse(draft);
    expect(result.success).toBe(false);
    const paths = result.error!.issues.map((i) => i.path.join("."));
    expect(paths).toEqual(expect.arrayContaining(["price", "images"]));
  });

  it("the demo catalog keeps at least one hidden draft on disk", () => {
    expect(loadAllProducts().some((p) => p.hidden === true)).toBe(true);
  });

  it("no public content function returns a hidden product", () => {
    const hidden = loadAllProducts().filter((p) => p.hidden === true);
    expect(hidden.length).toBeGreaterThan(0);
    for (const locale of ["uk", "en"] as const) {
      const visibleSlugs = getProducts(locale).map((p) => p.slug);
      for (const h of hidden) {
        expect(visibleSlugs).not.toContain(h.slug);
        expect(getProductBySlug(h.slug, locale)).toBeUndefined();
      }
    }
    expect(loadProducts().every((p) => p.hidden !== true)).toBe(true);
  });
});

describe("blank optional fields and photo alt (AC-13)", () => {
  it("treats blank details as absent and drops blank colours", () => {
    const product = productSchema.parse(fixture("in-stock-no-details.json"));
    expect(product.materials).toBeUndefined();
    expect(product.dimensions).toBeUndefined();
    expect(product.colors).toEqual([]);
    const view = localizeProduct(product, "en");
    expect(view.materials).toBeUndefined();
    expect(view.dimensions).toBeUndefined();
    expect(view.colors).toEqual([]);
  });

  it("falls back to the product title in the page's locale for a photo without alt", () => {
    const product = productSchema.parse(fixture("photo-without-alt.json"));
    expect(localizeProduct(product, "uk").images.map((i) => i.alt)).toEqual(["Брелок", "Брелок"]);
    expect(localizeProduct(product, "en").images.map((i) => i.alt)).toEqual(["Key fob", "Key fob"]);
  });

  it("ignores a lead time on an in-stock product", () => {
    const product = productSchema.parse({ ...(fixture("in-stock-no-details.json") as object), leadTimeDays: 10 });
    expect(localizeProduct(product, "uk").leadTimeDays).toBeUndefined();
  });

  it("requires a lead time of at least one day on a made-to-order product", () => {
    const base = { ...(fixture("in-stock-no-details.json") as object), availability: "made_to_order" };
    expect(productSchema.safeParse(base).success).toBe(false);
    expect(productSchema.safeParse({ ...base, leadTimeDays: 0 }).success).toBe(false);
    const ok = productSchema.parse({ ...base, leadTimeDays: 14 });
    expect(localizeProduct(ok, "uk").leadTimeDays).toBe(14);
  });
});

describe("site settings schema", () => {
  it("accepts a valid settings file", () => {
    expect(siteSettingsSchema.safeParse(fixture("site-valid.json")).success).toBe(true);
  });

  it("rejects an invalid Instagram handle, naming the field", () => {
    const result = siteSettingsSchema.safeParse(fixture("site-bad-handle.json"));
    expect(result.success).toBe(false);
    expect(result.error!.issues.map((i) => i.path.join("."))).toContain("instagramHandle");
  });
});

// --- CMS drift: public/admin/config.yml must mirror the zod schemas ---------------------------

type CmsField = { name: string; widget?: string; fields?: CmsField[]; field?: CmsField };
type CmsFile = { name: string; file: string; fields: CmsField[] };
type CmsCollection = { name: string; folder?: string; files?: CmsFile[]; fields?: CmsField[] };

const config = loadYaml(fs.readFileSync(path.join(root, "public/admin/config.yml"), "utf8")) as {
  collections: CmsCollection[];
};

/** Field-name tree of a zod object, unwrapping optional/default/pipe (normalisation) and arrays. */
function zodTree(schema: z.ZodType): Record<string, unknown> | null {
  let s: z.ZodType = schema;
  for (;;) {
    if (s instanceof z.ZodOptional || s instanceof z.ZodDefault) s = s.unwrap() as z.ZodType;
    else if (s instanceof z.ZodPipe) s = s.out as z.ZodType;
    else if (s instanceof z.ZodArray) s = s.element as z.ZodType;
    else break;
  }
  if (!(s instanceof z.ZodObject)) return null;
  return Object.fromEntries(Object.entries(s.shape).map(([k, v]) => [k, zodTree(v as z.ZodType)]));
}

function cmsTree(fields: CmsField[]): Record<string, unknown> {
  return Object.fromEntries(fields.map((f) => [f.name, f.fields ? cmsTree(f.fields) : null]));
}

describe("CMS config drift", () => {
  const cases: [string, string, z.ZodType][] = [
    ["categories", "content/categories", categorySchema],
    ["products", "content/products", productBaseSchema],
  ];
  for (const [name, folder, schema] of cases) {
    it(`collection "${name}" mirrors its zod schema`, () => {
      const collection = config.collections.find((c) => c.name === name);
      expect(collection, `collection ${name} missing in config.yml`).toBeDefined();
      expect(collection!.folder).toBe(folder);
      expect(cmsTree(collection!.fields!)).toEqual(zodTree(schema));
    });
  }

  it(`file collection "settings" mirrors the site settings schema`, () => {
    const collection = config.collections.find((c) => c.name === "settings");
    expect(collection, "collection settings missing in config.yml").toBeDefined();
    const file = collection!.files!.find((f) => f.file === "content/site.json");
    expect(file, "content/site.json missing in the settings collection").toBeDefined();
    expect(cmsTree(file!.fields)).toEqual(zodTree(siteSettingsSchema));
  });
});
