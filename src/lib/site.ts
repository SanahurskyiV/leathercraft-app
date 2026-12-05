import { LOCALE_SEGMENT, type Locale } from "@/i18n/routing";

// Canonical origin for absolute URLs (canonical, hreflang, sitemap).
// Override per environment with NEXT_PUBLIC_SITE_URL; the default is the Cloudflare Pages URL.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://pundyk-leathercraft.pages.dev").replace(
  /\/$/,
  "",
);

/** Absolute address of the catalog page. */
export function catalogUrl(locale: Locale): string {
  return `${localeRoot(locale)}catalog/`;
}

/** Absolute address of a category page (catalog-browsing ADR-0002). */
export function categoryUrl(locale: Locale, slug: string): string {
  return `${localeRoot(locale)}catalog/${slug}/`;
}

/** Absolute address of a product page, with the trailing slash the static export uses. */
export function productUrl(locale: Locale, slug: string): string {
  return `${localeRoot(locale)}products/${slug}/`;
}

/** Absolute address of a locale's home page: /ua/ for Ukrainian, /en/ for English (ADR-0004). */
export function localeRoot(locale: Locale): string {
  return `${SITE_URL}/${LOCALE_SEGMENT[locale]}/`;
}
