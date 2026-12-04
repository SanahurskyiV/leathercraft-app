import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { load as loadYaml } from "js-yaml";
import { z } from "zod";
import { categorySchema, productSchema } from "./schema";
import { getProductBySlug, loadCategories, loadProducts } from "./index";

const root = process.cwd();

describe("content files", () => {
  it("every category and product file validates against its schema", () => {
    expect(loadCategories().length).toBeGreaterThan(0);
    expect(loadProducts().length).toBeGreaterThan(0);
  });

  it("rejects a deliberately broken product fixture", () => {
    const broken = JSON.parse(fs.readFileSync(path.join(__dirname, "__fixtures__/broken-product.json"), "utf8"));
    const result = productSchema.safeParse(broken);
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
});

// --- CMS drift: public/admin/config.yml must mirror the zod schemas ---------------------------

type CmsField = { name: string; widget?: string; fields?: CmsField[] };
type CmsCollection = { name: string; folder: string; fields: CmsField[] };

const config = loadYaml(fs.readFileSync(path.join(root, "public/admin/config.yml"), "utf8")) as {
  collections: CmsCollection[];
};

/** Field-name tree of a zod object, unwrapping optional/default and array-of-object. */
function zodTree(schema: z.ZodType): Record<string, unknown> | null {
  let s: z.ZodType = schema;
  for (;;) {
    if (s instanceof z.ZodOptional || s instanceof z.ZodDefault) s = s.unwrap() as z.ZodType;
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
    ["products", "content/products", productSchema],
  ];
  for (const [name, folder, schema] of cases) {
    it(`collection "${name}" mirrors its zod schema`, () => {
      const collection = config.collections.find((c) => c.name === name);
      expect(collection, `collection ${name} missing in config.yml`).toBeDefined();
      expect(collection!.folder).toBe(folder);
      expect(cmsTree(collection!.fields)).toEqual(zodTree(schema));
    });
  }
});
