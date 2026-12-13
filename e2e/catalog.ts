import fs from "node:fs";
import path from "node:path";
import { SEGMENT, type Locale } from "./locales";

// The owner's catalog as the e2e specs see it: read from content/ (the files the build used), so
// the specs follow the owner's edits instead of pinning product names. Each case the specs need
// (sold out, made to order, a hidden draft, …) is found by its properties, not by its address.
// The cases the real catalog may not have (an empty or hidden-only category, a Ukrainian-only
// name) are unit-tested over src/lib/content/__fixtures__/demo-catalog.

type Text = { uk: string; en?: string };
export type ContentProduct = {
  slug: string;
  hidden?: boolean;
  title?: Text;
  description?: Text;
  category?: string;
  price?: number;
  availability?: "in_stock" | "made_to_order" | "sold_out";
  leadTimeDays?: number;
  embossing?: boolean;
  materials?: Text;
  dimensions?: Text;
  colors?: Text[];
  model?: string;
  dateAdded?: string;
  images: { src: string; alt?: Text }[];
};
export type ContentCategory = { slug: string; title: Text; order?: number; image?: { src: string; alt?: Text } };

const root = process.cwd();
const readDir = <T>(dir: string): T[] =>
  fs
    .readdirSync(path.join(root, dir))
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(root, dir, f), "utf8")) as T);

export const allProducts = readDir<ContentProduct>("content/products");
export const visibleProducts = allProducts.filter((p) => p.hidden !== true);
export const hiddenProducts = allProducts.filter((p) => p.hidden === true);
export const categories = readDir<ContentCategory>("content/categories");

/** The text in a locale, English falling back to Ukrainian (as resolveLocalized does). */
export const text = (t: Text | undefined, locale: Locale) => (locale === "en" ? t?.en?.trim() || t?.uk : t?.uk) ?? "";

/** Listing order (spec §5 Order): available first, newest first, undated last, ties by address. */
export function ordered(products: readonly ContentProduct[]): string[] {
  const group = (p: ContentProduct) => (p.availability === "sold_out" ? 1 : 0);
  return [...products]
    .sort((a, b) => {
      if (group(a) !== group(b)) return group(a) - group(b);
      if (a.dateAdded !== b.dateAdded) {
        if (a.dateAdded === undefined) return 1;
        if (b.dateAdded === undefined) return -1;
        return a.dateAdded < b.dateAdded ? 1 : -1;
      }
      return a.slug < b.slug ? -1 : 1;
    })
    .map((p) => p.slug);
}

/** Categories holding a visible product, in the owner's order. */
export const publishedCategories = categories
  .filter((c) => visibleProducts.some((p) => p.category === c.slug))
  .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.slug < b.slug ? -1 : 1));

const first = (pred: (p: ContentProduct) => boolean) => visibleProducts.find(pred);

/** An in-stock product with details (materials and colours) and several photos. */
export const IN_STOCK = first(
  (p) => p.availability === "in_stock" && !!p.materials && (p.colors?.length ?? 0) > 0 && p.images.length > 1,
);
/** A made-to-order product with a lead time and embossing, and no details. */
export const MADE_TO_ORDER = first(
  (p) =>
    p.availability === "made_to_order" &&
    !!p.leadTimeDays &&
    p.embossing === true &&
    !p.materials &&
    !p.dimensions &&
    !p.colors?.length,
);
export const SOLD_OUT = first((p) => p.availability === "sold_out" && p.price !== undefined);
/** The product with the longest Ukrainian name, for the wrapping checks. */
export const LONGEST_NAME = [...visibleProducts].sort(
  (a, b) => (b.title?.uk.length ?? 0) - (a.title?.uk.length ?? 0),
)[0];
export const HIDDEN = hiddenProducts[0];
/** The product with the most photos (at least three), for the photo viewer. */
export const GALLERY = [...visibleProducts]
  .filter((p) => p.images.length >= 3)
  .sort((a, b) => b.images.length - a.images.length || (a.slug < b.slug ? -1 : 1))[0];

export const productUrl = (locale: Locale, slug: string) => `/${SEGMENT[locale]}/products/${slug}/`;

/** "4 800 грн" / "UAH 4,800" in any of the spacings the formatter may use. */
export function priceText(price: number, locale: Locale): RegExp {
  const digits = String(price).replace(/\B(?=(\d{3})+(?!\d))/g, locale === "uk" ? "\\s?" : ",?");
  return new RegExp(digits);
}

/** Width and height of a JPEG under public/, read from its frame header (no image library). */
export function jpegSize(src: string): { width: number; height: number } {
  const buf = fs.readFileSync(path.join(root, "public", src));
  let i = 2;
  while (i < buf.length) {
    const marker = buf[i + 1];
    const length = buf.readUInt16BE(i + 2);
    // SOF0–SOF15 except DHT (C4), JPG (C8) and DAC (CC) carry the frame size
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + length;
  }
  throw new Error(`no JPEG frame header in ${src}`);
}

const isLandscape = (p: ContentProduct) => {
  const { width, height } = jpegSize(p.images[0].src);
  return width > height;
};
/** A product whose main photo is landscape, and one whose main photo is portrait. */
export const LANDSCAPE = first((p) => /\.jpe?g$/i.test(p.images[0].src) && isLandscape(p));
export const PORTRAIT = first((p) => /\.jpe?g$/i.test(p.images[0].src) && !isLandscape(p));
