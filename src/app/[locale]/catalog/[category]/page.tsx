import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CatalogView, getCardLabels } from "@/features/catalog";
import { categoryMetadata } from "@/features/seo";
import { ListingLink } from "@/components/listing-link";
import { localeFromSegment, routing } from "@/i18n/routing";
import { routeLocale } from "@/i18n/route-locale";
import { getListing, getPublishedCategories, getPublishedCategory } from "@/lib/content";

// A category page (spec §5 Category page; ADR-0002 address /<locale>/catalog/<category>/): its
// name, its description when the owner wrote one, the category row with it marked, and its
// visible products in listing order. Only published categories get a page, so an empty or
// hidden-only category's address is the site's not-found view (AC-09).

export const dynamicParams = false;

export function generateStaticParams({ params }: { params: { locale: string } }) {
  const locale = localeFromSegment(params.locale) ?? routing.defaultLocale;
  return getPublishedCategories(locale).map((c) => ({ category: c.slug }));
}

type Params = { params: Promise<{ locale: string; category: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale: segment, category: slug } = await params;
  const locale = routeLocale(segment);
  const category = getPublishedCategory(slug, locale);
  if (!category) return {};
  const t = await getTranslations({ locale, namespace: "Listing.meta" });
  return categoryMetadata(category, locale, (key, values) => t(key, values));
}

export default async function CategoryPage({ params }: Params) {
  const { locale: segment, category: slug } = await params;
  const locale = routeLocale(segment);
  setRequestLocale(locale);

  const category = getPublishedCategory(slug, locale);
  if (!category) notFound();
  const t = await getTranslations({ locale, namespace: "Listing" });

  return (
    <CatalogView
      heading={category.title}
      description={category.description}
      categories={getPublishedCategories(locale)}
      currentCategory={category.slug}
      categoriesLabel={t("categories")}
      products={getListing(locale, category.slug)}
      labels={await getCardLabels(locale)}
      Link={ListingLink}
    />
  );
}
