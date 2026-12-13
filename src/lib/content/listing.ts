// Listing rules (feature ADR-0001): which products come first and which categories exist publicly.
// orderListing / publishedCategories are pure (no fs, no locale) and shared by the pages (through
// the getters at the end of this file), the image-pruning step and the address guard, so every
// consumer applies one rule. The getters read content/** only through the loaders in ./index.

import type { Locale } from "@/i18n/routing";
import { loadCategories, loadProducts, localizeProduct, type LocalizedCategory, type LocalizedProduct } from "./index";
import { resolveLocalized } from "./localize";
import type { Localized } from "./schema";

type Orderable = { slug: string; availability?: string; dateAdded?: string };
type CategoryLike = { slug: string; order: number };
type ProductRef = { category?: string; hidden?: boolean };

function byAddress(a: { slug: string }, b: { slug: string }): number {
  return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
}

/**
 * Listing order (spec §5 Order): available (in stock and made to order together) before sold out;
 * within a group the newest `dateAdded` first, undated after the dated; ties by address ascending.
 * Locale-independent and stable for any input order. Returns a new array.
 */
export function orderListing<T extends Orderable>(products: readonly T[]): T[] {
  return [...products].sort((a, b) => {
    const groupA = a.availability === "sold_out" ? 1 : 0;
    const groupB = b.availability === "sold_out" ? 1 : 0;
    if (groupA !== groupB) return groupA - groupB;
    if (a.dateAdded !== b.dateAdded) {
      if (a.dateAdded === undefined) return 1;
      if (b.dateAdded === undefined) return -1;
      // YYYY-MM-DD compares correctly as a string; newest first.
      return a.dateAdded < b.dateAdded ? 1 : -1;
    }
    return byAddress(a, b);
  });
}

/**
 * Published categories (spec §5 Category page): the categories holding at least one visible
 * product, in the owner's order, ties by address. A category whose products are all hidden, or
 * that has none, is not published: no page, tile, row entry or preview. Reads no files.
 */
export function publishedCategories<C extends CategoryLike>(
  categories: readonly C[],
  products: readonly ProductRef[],
): C[] {
  const used = new Set(products.filter((p) => p.hidden !== true && p.category).map((p) => p.category));
  return categories.filter((c) => used.has(c.slug)).sort((a, b) => a.order - b.order || byAddress(a, b));
}

// --- Localized listings over the content on disk -----------------------------------------------
// The getters below apply the pure rules above to content/**, through the loaders in ./index.
// Public functions never return a hidden product or a category without a visible product.

/** How many available products the home page's selection shows: one row of four (owner, 2026-12-11). */
export const HOME_SELECTION_SIZE = 4;

export type ListingPhoto = { src: string; alt: string };
export type PublishedCategory = LocalizedCategory & { photo: ListingPhoto };

/** The home selection: the first four available products of the catalog listing. */
export function selectHome<T extends { availability?: string }>(listing: readonly T[]): T[] {
  return listing.filter((p) => p.availability !== "sold_out").slice(0, HOME_SELECTION_SIZE);
}

/** How many products «You may also like» shows under a product: one row of four. */
export const RELATED_SIZE = 4;

/**
 * «You may also like» under a product (owner, 2026-12-13): the same model in its other colours
 * first, then the rest of its category, each in listing order; never the product itself.
 */
export function selectRelated<T extends { slug: string; category?: string; model?: string }>(
  product: T,
  listing: readonly T[],
): T[] {
  const model = product.model?.toLowerCase();
  const sameModel = (p: T) => model !== undefined && p.model?.toLowerCase() === model;
  const others = listing.filter((p) => p.slug !== product.slug);
  return [...others.filter(sameModel), ...others.filter((p) => !sameModel(p) && p.category === product.category)].slice(
    0,
    RELATED_SIZE,
  );
}

/**
 * A category's tile and share-preview photo (spec §5 Category photo): its own photo, described by
 * the photo description → the Ukrainian one → the category name → the Ukrainian name; without
 * one, the main photo of the first product in its listing, with that photo's own description.
 */
export function categoryPhoto(
  category: { title: Localized; image?: { src: string; alt?: Localized } },
  listing: readonly { images: readonly ListingPhoto[] }[],
  locale: Locale,
): ListingPhoto {
  if (category.image) {
    const alt = category.image.alt ? resolveLocalized(category.image.alt, locale) : "";
    return { src: category.image.src, alt: alt || resolveLocalized(category.title, locale) };
  }
  return listing[0].images[0];
}

/** Every visible product in listing order, or only those of one category. */
export function getListing(locale: Locale, categorySlug?: string): LocalizedProduct[] {
  const products = loadProducts().filter((p) => categorySlug === undefined || p.category === categorySlug);
  return orderListing(products).map((p) => localizeProduct(p, locale));
}

/** The home page's selection: up to four available products; empty when all are sold out. */
export function getHomeSelection(locale: Locale): LocalizedProduct[] {
  return selectHome(getListing(locale));
}

/** «You may also like» for a visible product; empty for an unknown one. */
export function getRelated(slug: string, locale: Locale): LocalizedProduct[] {
  const listing = getListing(locale);
  const product = listing.find((p) => p.slug === slug);
  return product ? selectRelated(product, listing) : [];
}

/** Categories with a visible product, in the owner's order, each with its resolved photo. */
export function getPublishedCategories(locale: Locale): PublishedCategory[] {
  const products = loadProducts();
  return publishedCategories(loadCategories(), products).map((c) => {
    const listing = orderListing(products.filter((p) => p.category === c.slug)).map((p) => localizeProduct(p, locale));
    return {
      slug: c.slug,
      title: resolveLocalized(c.title, locale),
      description: c.description ? resolveLocalized(c.description, locale) : undefined,
      photo: categoryPhoto(c, listing, locale),
    };
  });
}

/** One published category by address; `undefined` for an unpublished or unknown one. */
export function getPublishedCategory(slug: string, locale: Locale): PublishedCategory | undefined {
  return getPublishedCategories(locale).find((c) => c.slug === slug);
}
