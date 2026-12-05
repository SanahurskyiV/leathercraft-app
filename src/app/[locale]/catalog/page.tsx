import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CatalogView, getCardLabels } from "@/features/catalog";
import { catalogMetadata } from "@/features/seo";
import { ListingLink } from "@/components/listing-link";
import type { Locale } from "@/i18n/routing";
import { getListing, getPublishedCategories, getSiteSettings } from "@/lib/content";

// The catalog page (spec §5 Catalog page; ADR-0002 address /<locale>/catalog/): every visible
// product in listing order, the category row above, or a note when nothing is visible.

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Listing.meta" });
  return catalogMetadata(locale, (key, values) => t(key, values));
}

export default async function CatalogPage({ params }: Params) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Listing" });
  const { instagramHandle } = getSiteSettings(locale);

  return (
    <CatalogView
      heading={t("catalogHeading")}
      categories={getPublishedCategories(locale)}
      categoriesLabel={t("categories")}
      products={getListing(locale)}
      labels={await getCardLabels(locale)}
      Link={ListingLink}
      empty={{ text: t("empty"), linkLabel: t("emptyLink"), instagramHandle }}
    />
  );
}
