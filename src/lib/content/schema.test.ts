import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { load as loadYaml } from "js-yaml";
import { z } from "zod";
import { categorySchema, pageSchema, productBaseSchema, productSchema, siteSettingsSchema } from "./schema";
import {
  getPage,
  getProductBySlug,
  PAGE_SLUGS,
  getProducts,
  getSiteSettings,
  loadAllProducts,
  loadCategories,
  loadProducts,
  localizeProduct,
} from "./index";
import { useDemoCatalog } from "./__fixtures__/demo-catalog";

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
    const uk = getProductBySlug("olive-tote", "uk");
    const en = getProductBySlug("olive-tote", "en");
    expect(uk?.title).toBeTruthy();
    expect(en?.title).toBeTruthy();
    expect(getProductBySlug("no-such-product", "uk")).toBeUndefined();
  });

  it("every category photo and product photo is in public/", () => {
    for (const c of loadCategories()) {
      if (c.image) expect(fs.existsSync(path.join(root, "public", c.image.src)), c.image.src).toBe(true);
    }
    for (const p of loadAllProducts()) {
      for (const img of p.images) expect(fs.existsSync(path.join(root, "public", img.src)), img.src).toBe(true);
    }
  });

  it("reads the site settings for both locales", () => {
    const uk = getSiteSettings("uk");
    const en = getSiteSettings("en");
    expect(uk.instagramHandle).toMatch(/^[A-Za-z0-9._]{1,30}$/);
    expect(uk.giftWrapping).toBeTruthy();
    expect(en.giftWrapping).toBeTruthy();
  });
});

describe("text pages", () => {
  it("reads every footer page for both locales, its text in Markdown", () => {
    for (const slug of PAGE_SLUGS) {
      for (const locale of ["uk", "en"] as const) {
        const page = getPage(slug, locale);
        expect(page.title, `${slug} ${locale}`).toBeTruthy();
        expect(page.description, `${slug} ${locale}`).toBeTruthy();
        expect(page.body, `${slug} ${locale}`).toBeTruthy();
      }
    }
  });

  it("rejects a page without a Ukrainian text, naming the field", () => {
    const result = pageSchema.safeParse({
      title: { uk: "Про мене" },
      description: { uk: "Опис" },
      body: { en: "Text" },
    });
    expect(result.success).toBe(false);
    expect(result.error!.issues.map((i) => i.path.join("."))).toContain("body.uk");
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

describe("date added (AC-05, AC-07)", () => {
  const base = fixture("in-stock-no-details.json") as object;

  it("accepts a plain calendar day on any product", () => {
    expect(productSchema.parse({ ...base, dateAdded: "2026-11-20" }).dateAdded).toBe("2026-11-20");
    expect(
      productBaseSchema.parse({ ...(fixture("hidden-incomplete.json") as object), dateAdded: "2024-02-29" }).dateAdded,
    ).toBe("2024-02-29");
  });

  it("reads an emptied or missing date added as absent", () => {
    expect(productSchema.parse({ ...base, dateAdded: "" }).dateAdded).toBeUndefined();
    expect(productSchema.parse({ ...base, dateAdded: null }).dateAdded).toBeUndefined();
    expect(productSchema.parse(base).dateAdded).toBeUndefined();
  });

  it("rejects an impossible day or another format, even on a hidden draft", () => {
    const result = productBaseSchema.safeParse(fixture("bad-date.json"));
    expect(result.success).toBe(false);
    expect(result.error!.issues.map((i) => i.path.join("."))).toContain("dateAdded");
    for (const bad of ["05.12.2026", "2026-13-01", "2026-12-5", "2026-12-05T00:00:00Z", "2025-02-29"]) {
      expect(productBaseSchema.safeParse({ slug: "x", hidden: true, dateAdded: bad }).success, bad).toBe(false);
    }
  });
});

describe("category photo (AC-04, AC-09)", () => {
  it("accepts a category photo with its own localized description", () => {
    const category = categorySchema.parse(fixture("category-with-image.json"));
    expect(category.image).toEqual({
      src: "/images/categories/belts.jpg",
      alt: { uk: "Ремені на дерев'яному столі", en: "Belts on a wooden table" },
    });
  });

  it("accepts a category photo without a description", () => {
    const category = categorySchema.parse(fixture("category-image-no-alt.json"));
    expect(category.image).toEqual({ src: "/images/categories/belts.jpg", alt: undefined });
  });

  it("reads an emptied photo as no photo", () => {
    expect(categorySchema.parse(fixture("category-empty-image.json")).image).toBeUndefined();
    expect(categorySchema.parse({ slug: "belts", title: { uk: "Ремені" }, image: null }).image).toBeUndefined();
  });

  it("rejects a category photo outside the categories photo folder", () => {
    const data = { slug: "belts", title: { uk: "Ремені" }, image: { src: "/images/products/belts.jpg" } };
    const result = categorySchema.safeParse(data);
    expect(result.success).toBe(false);
    expect(result.error!.issues.map((i) => i.path.join("."))).toContain("image.src");
  });

  it("keeps categories without a photo valid", () => {
    expect(categorySchema.parse({ slug: "belts", title: { uk: "Ремені" } }).image).toBeUndefined();
  });
});

describe("edge-case catalog fixture (the former demo catalog)", () => {
  useDemoCatalog();

  it("has the categories that prove the own-photo, fallback, empty and hidden-only cases", () => {
    const bySlug = new Map(loadCategories().map((c) => [c.slug, c]));
    expect([...bySlug.keys()]).toEqual(["large", "medium", "small", "demo-hidden-only", "demo-empty"]);
    expect(bySlug.get("large")!.image?.src).toBe("/images/categories/demo-large-bags.jpg");
    expect(bySlug.get("medium")!.image).toBeUndefined();
    expect(bySlug.get("demo-hidden-only")!.image?.src).toBe("/images/categories/demo-mini-bags.jpg");
  });

  it("dates the available demo products and leaves one undated", () => {
    const dates = Object.fromEntries(loadAllProducts().map((p) => [p.slug, p.dateAdded]));
    expect(dates["demo-large-tote"]).toBe("2026-11-20");
    expect(dates["demo-weekender"]).toBe("2026-11-28");
    expect(dates["demo-sold-out-briefcase"]).toBe("2026-12-01");
    expect(dates["demo-large-shopper"]).toBeUndefined();
    expect(dates["demo-medium-satchel"]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(dates["demo-draft-laptop-bag"]! > "2030-01-01").toBe(true);
  });

  it("keeps the mini bags category hidden-only", () => {
    const miniBags = loadAllProducts().filter((p) => p.category === "demo-hidden-only");
    expect(miniBags.length).toBeGreaterThan(0);
    expect(miniBags.every((p) => p.hidden === true)).toBe(true);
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

  it(`file collection "pages" has every text page and mirrors the page schema`, () => {
    const collection = config.collections.find((c) => c.name === "pages");
    expect(collection, "collection pages missing in config.yml").toBeDefined();
    expect(collection!.files!.map((f) => f.file)).toEqual(PAGE_SLUGS.map((slug) => `content/pages/${slug}.json`));
    for (const file of collection!.files!) expect(cmsTree(file.fields), file.file).toEqual(zodTree(pageSchema));
  });
});
