import fs from "node:fs";
import path from "node:path";
import type { Locale } from "@/i18n/routing";
import { categorySchema, productSchema, type Category, type Localized, type Product } from "./schema";

// The ONLY module that reads content/**. Features and routes call these typed functions,
// never fs directly. Runs at build time only (static export).

const CONTENT_DIR = path.join(process.cwd(), "content");

/** The one place the en → uk fallback is applied. */
export function resolveLocalized(value: Localized, locale: Locale): string {
  return locale === "en" && value.en ? value.en : value.uk;
}

function readCollection<T>(dir: string, parse: (data: unknown) => T & { slug: string }): T[] {
  const full = path.join(CONTENT_DIR, dir);
  if (!fs.existsSync(full)) return [];
  return fs
    .readdirSync(full)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((file) => {
      const raw = JSON.parse(fs.readFileSync(path.join(full, file), "utf8"));
      let item: T & { slug: string };
      try {
        item = parse(raw);
      } catch (error) {
        throw new Error(`Invalid content file content/${dir}/${file}: ${String(error)}`);
      }
      if (`${item.slug}.json` !== file) {
        throw new Error(`content/${dir}/${file}: slug "${item.slug}" must match the file name`);
      }
      return item;
    });
}

export function loadCategories(): Category[] {
  return readCollection("categories", (d) => categorySchema.parse(d)).sort((a, b) => a.order - b.order);
}

export function loadProducts(): Product[] {
  const categories = new Set(loadCategories().map((c) => c.slug));
  const products = readCollection("products", (d) => productSchema.parse(d));
  for (const p of products) {
    if (!categories.has(p.category)) {
      throw new Error(`content/products/${p.slug}.json: unknown category "${p.category}"`);
    }
  }
  return products;
}

export type LocalizedCategory = { slug: string; title: string; description?: string };
export type LocalizedProduct = Omit<Product, "title" | "description" | "images"> & {
  title: string;
  description: string;
  images: { src: string; alt: string }[];
};

function localizeCategory(c: Category, locale: Locale): LocalizedCategory {
  return {
    slug: c.slug,
    title: resolveLocalized(c.title, locale),
    description: c.description ? resolveLocalized(c.description, locale) : undefined,
  };
}

function localizeProduct(p: Product, locale: Locale): LocalizedProduct {
  return {
    ...p,
    title: resolveLocalized(p.title, locale),
    description: resolveLocalized(p.description, locale),
    images: p.images.map((img) => ({ src: img.src, alt: resolveLocalized(img.alt, locale) })),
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
