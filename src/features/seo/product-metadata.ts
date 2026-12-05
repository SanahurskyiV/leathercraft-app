import type { Metadata } from "next";
import type { LocalizedProduct } from "@/lib/content";
import type { Locale } from "@/i18n/routing";
import { SITE_URL, productUrl } from "@/lib/site";

// Product page metadata (sad §8 SEO): title and description name the product and the brand in
// the page's language; the canonical is built from locale + slug only, so a changed name or
// price keeps the address (AC-11). The share card shows the main photo, the name and — unless
// sold out — the price. hreflang alternates and JSON-LD come in roadmap step 6 (sad §2).

/** A translator for the `ProductPage` namespace (next-intl's `t`). */
export type ProductMetaKey = "meta.title" | "meta.description" | "meta.shareTitle" | "price" | "availability.sold_out";
export type ProductPageTranslator = (key: ProductMetaKey, values?: Record<string, string | number>) => string;

const DESCRIPTION_LIMIT = 160;

function clip(text: string, limit: number): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length <= limit ? flat : `${flat.slice(0, limit - 1).trimEnd()}…`;
}

export function buildProductMetadata(product: LocalizedProduct, locale: Locale, t: ProductPageTranslator): Metadata {
  const url = productUrl(locale, product.slug);
  const soldOut = product.availability === "sold_out";
  const title = t("meta.title", { title: product.title });
  const description = clip(
    t("meta.description", { title: product.title, description: product.description }),
    DESCRIPTION_LIMIT,
  );
  const state = soldOut ? t("availability.sold_out") : t("price", { price: product.price });
  const main = product.images[0];

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: "Pundyk Leathercraft",
      locale: locale === "uk" ? "uk_UA" : "en_US",
      title: t("meta.shareTitle", { title: product.title, state }),
      description,
      images: main ? [{ url: `${SITE_URL}${main.src}`, alt: main.alt, width: 1200, height: 800 }] : [],
    },
  };
}
