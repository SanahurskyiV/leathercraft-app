import type { Metadata } from "next";
import type { PublishedCategory } from "@/lib/content";
import { routing, type Locale } from "@/i18n/routing";
import { SITE_URL, localeRoot } from "@/lib/site";

// Listing page metadata (spec §5 Share preview, sad §8 SEO metadata): title «<page name> —
// Pundyk Leathercraft», a description (the category's own, or a fixed interface text), an
// absolute canonical and a share preview photo — the fixed brand photo for the home and catalog
// pages, the category photo (or its fallback) for a category page. Language alternates for the
// catalog and category pages come in roadmap step 6 (sad §2 deviation).

const BRAND = "Pundyk Leathercraft";

/** The fixed brand photo of the home and catalog previews: a developer asset (spec §8 open question 1). */
export const BRAND_PHOTO = "/images/brand/demo-brand.jpg";

/** A translator for the `Listing.meta` namespace (next-intl's `t`). */
export type ListingMetaKey =
  "homeName" | "catalogName" | "catalogDescription" | "homeDescription" | "categoryDescription" | "brandPhotoAlt";
export type ListingMetaTranslator = (key: ListingMetaKey, values?: Record<string, string | number>) => string;

export type ListingMetadataInput = {
  pageName: string;
  description: string;
  image: { src: string; alt: string };
  /** Path after the locale, with the trailing slash, e.g. "/catalog/large/". */
  path: string;
  locale: Locale;
};

export function buildListingMetadata({ pageName, description, image, path, locale }: ListingMetadataInput): Metadata {
  const url = `${localeRoot(locale)}${path.slice(1)}`;
  const title = `${pageName} — ${BRAND}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: BRAND,
      locale: locale === "uk" ? "uk_UA" : "en_US",
      title,
      description,
      images: [{ url: `${SITE_URL}${image.src}`, alt: image.alt }],
    },
  };
}

/** The catalog page: fixed name, fixed description, the brand photo. */
export function catalogMetadata(locale: Locale, t: ListingMetaTranslator): Metadata {
  return buildListingMetadata({
    pageName: t("catalogName"),
    description: t("catalogDescription"),
    image: { src: BRAND_PHOTO, alt: t("brandPhotoAlt") },
    path: "/catalog/",
    locale,
  });
}

/** A category page: its name, its own description (or a fixed text naming it), its photo. */
export function categoryMetadata(category: PublishedCategory, locale: Locale, t: ListingMetaTranslator): Metadata {
  return buildListingMetadata({
    pageName: category.title,
    description: category.description ?? t("categoryDescription", { name: category.title }),
    image: category.photo,
    path: `/catalog/${category.slug}/`,
    locale,
  });
}
/** The home page: fixed name and description, the brand photo, and the language alternates. */
export function homeMetadata(locale: Locale, t: ListingMetaTranslator): Metadata {
  const metadata = buildListingMetadata({
    pageName: t("homeName"),
    description: t("homeDescription"),
    image: { src: BRAND_PHOTO, alt: t("brandPhotoAlt") },
    path: "/",
    locale,
  });
  return {
    ...metadata,
    alternates: {
      ...metadata.alternates,
      languages: {
        ...Object.fromEntries(routing.locales.map((l) => [l, localeRoot(l)])),
        "x-default": localeRoot(routing.defaultLocale),
      },
    },
  };
}

/** A text page from the footer: its own title and description, the brand photo, and the
 *  language alternates (the same slug in every locale). */
export function textPageMetadata(
  page: { slug: string; title: string; description: string },
  locale: Locale,
  t: ListingMetaTranslator,
): Metadata {
  const path = `/${page.slug}/`;
  const metadata = buildListingMetadata({
    pageName: page.title,
    description: page.description,
    image: { src: BRAND_PHOTO, alt: t("brandPhotoAlt") },
    path,
    locale,
  });
  const url = (l: Locale) => `${localeRoot(l)}${page.slug}/`;
  return {
    ...metadata,
    alternates: {
      ...metadata.alternates,
      languages: {
        ...Object.fromEntries(routing.locales.map((l) => [l, url(l)])),
        "x-default": url(routing.defaultLocale),
      },
    },
  };
}
