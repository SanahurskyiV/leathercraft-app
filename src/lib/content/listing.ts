// Listing rules (feature ADR-0001): which products come first and which categories exist publicly.
// Pure functions — no fs, no locale — shared by the pages (through the content getters), the
// image-pruning step and the address guard, so every consumer applies one rule.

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
