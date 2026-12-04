import fs from "node:fs";
import path from "node:path";
import type { Locale } from "@/i18n/routing";
import { CONTENT_DIR, resolveLocalized } from "./localize";
import {
  categorySchema,
  productBaseSchema,
  productSchema,
  type Category,
  type Product,
  type ProductBase,
} from "./schema";

// The ONLY module that reads content/**. Features and routes call these typed functions,
// never fs directly. Runs at build time only (static export).
//
// Visibility (feature ADR-0002): every product file is parsed with the lenient base schema;
// only products that are not hidden are parsed strictly and returned by the public functions.
// A hidden product is absent from every public function — hiding means withholding even the
// fact that it exists.

export { resolveLocalized } from "./localize";
export { getSiteSettings, type LocalizedSiteSettings } from "./settings";

/**
 * One raw content file: its name and parsed JSON, before any schema is applied. A file whose
 * text is not JSON has `invalidJson: true` and no data, so the publication gate can name it.
 */
export type RawFile = { file: string; data: unknown; invalidJson?: true };

/** Parses the text of one content file without throwing on a JSON syntax error. */
export function parseRawFile(file: string, text: string): RawFile {
  try {
    return { file, data: JSON.parse(text) as unknown };
  } catch {
    return { file, data: undefined, invalidJson: true };
  }
}

/** Raw JSON of every file in a content collection, sorted by file name. */
export function readRawCollection(dir: string): RawFile[] {
  const full = path.join(CONTENT_DIR, dir);
  if (!fs.existsSync(full)) return [];
  return fs
    .readdirSync(full)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((file) => parseRawFile(file, fs.readFileSync(path.join(full, file), "utf8")));
}

function readCollection<T extends { slug: string }>(dir: string, parse: (data: unknown) => T): T[] {
  return readRawCollection(dir).map(({ file, data }) => {
    let item: T;
    try {
      item = parse(data);
    } catch (error) {
      throw new Error(`Invalid content file content/${dir}/${file}: ${String(error)}`);
    }
    if (`${item.slug}.json` !== file) {
      throw new Error(`content/${dir}/${file}: slug "${item.slug}" must match the file name`);
    }
    return item;
  });
}

/**
 * Would this version of a product file reach the live site? For tools that read product files
 * from elsewhere (the address guard reads git history), so they never carry their own schema.
 * True only for a visible product that meets the publication rules — a visible but incomplete
 * version stops the gate and is never deployed. Category existence is a cross-file check and is
 * not part of this answer.
 */
export function isPublishableProductFile(text: string): boolean {
  try {
    const data: unknown = JSON.parse(text);
    return isVisible(productBaseSchema.parse(data)) && productSchema.safeParse(data).success;
  } catch {
    return false;
  }
}

export function isVisible(p: { hidden?: boolean }): boolean {
  return p.hidden !== true;
}

export function loadCategories(): Category[] {
  return readCollection("categories", (d) => categorySchema.parse(d)).sort((a, b) => a.order - b.order);
}

/** Every product file, hidden drafts included, base-parsed. Not for rendering pages. */
export function loadAllProducts(): ProductBase[] {
  return readCollection("products", (d) => productBaseSchema.parse(d));
}

/** Visible products only, strictly parsed against the publication rules. */
export function loadProducts(): Product[] {
  const categories = new Set(loadCategories().map((c) => c.slug));
  const visible = readRawCollection("products").filter(({ data }) => isVisible(productBaseSchema.parse(data)));
  return visible.map(({ file, data }) => {
    let p: Product;
    try {
      p = productSchema.parse(data);
    } catch (error) {
      throw new Error(`Invalid content file content/products/${file}: ${String(error)}`);
    }
    if (`${p.slug}.json` !== file) {
      throw new Error(`content/products/${file}: slug "${p.slug}" must match the file name`);
    }
    if (!categories.has(p.category)) {
      throw new Error(`content/products/${file}: unknown category "${p.category}"`);
    }
    return p;
  });
}

export type LocalizedCategory = { slug: string; title: string; description?: string };
export type LocalizedProduct = Omit<
  Product,
  "title" | "description" | "images" | "materials" | "dimensions" | "colors" | "embossing"
> & {
  title: string;
  description: string;
  images: { src: string; alt: string }[];
  materials?: string;
  dimensions?: string;
  colors: string[];
  embossing: boolean;
};

function localizeCategory(c: Category, locale: Locale): LocalizedCategory {
  return {
    slug: c.slug,
    title: resolveLocalized(c.title, locale),
    description: c.description ? resolveLocalized(c.description, locale) : undefined,
  };
}

/** The locale-resolved view of a visible product: what pages render. */
export function localizeProduct(p: Product, locale: Locale): LocalizedProduct {
  const title = resolveLocalized(p.title, locale);
  return {
    ...p,
    title,
    description: resolveLocalized(p.description, locale),
    images: p.images.map((img) => ({ src: img.src, alt: img.alt ? resolveLocalized(img.alt, locale) : title })),
    materials: p.materials ? resolveLocalized(p.materials, locale) : undefined,
    dimensions: p.dimensions ? resolveLocalized(p.dimensions, locale) : undefined,
    colors: p.colors.map((c) => resolveLocalized(c, locale)),
    leadTimeDays: p.availability === "made_to_order" ? p.leadTimeDays : undefined,
    embossing: p.embossing === true,
  };
}

export function getCategories(locale: Locale): LocalizedCategory[] {
  return loadCategories().map((c) => localizeCategory(c, locale));
}

export function getProducts(locale: Locale): LocalizedProduct[] {
  return loadProducts().map((p) => localizeProduct(p, locale));
}

export function getProductBySlug(slug: string, locale: Locale): LocalizedProduct | undefined {
  const product = loadProducts().find((p) => p.slug === slug);
  return product ? localizeProduct(product, locale) : undefined;
}
