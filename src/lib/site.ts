// Canonical origin for absolute URLs (canonical, hreflang, sitemap).
// Override per environment with NEXT_PUBLIC_SITE_URL; the default is the Cloudflare Pages URL.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://pundyk-leathercraft.pages.dev").replace(
  /\/$/,
  "",
);
