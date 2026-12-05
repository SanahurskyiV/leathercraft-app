// Canonical origin for absolute URLs (canonical, hreflang, sitemap).
// Override per environment with NEXT_PUBLIC_SITE_URL; the default is the Cloudflare Pages URL.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://pundyk-leathercraft.pages.dev").replace(
  /\/$/,
  "",
);

/** Absolute address of the catalog page. */
export function catalogUrl(locale: string): string {
  return `${SITE_URL}/${locale}/catalog/`;
}

/** Absolute address of a category page (catalog-browsing ADR-0002). */
export function categoryUrl(locale: string, slug: string): string {
  return `${SITE_URL}/${locale}/catalog/${slug}/`;
}

/** Absolute address of a product page, with the trailing slash the static export uses. */
export function productUrl(locale: string, slug: string): string {
  return `${SITE_URL}/${locale}/products/${slug}/`;
}
