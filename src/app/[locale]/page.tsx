import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCardLabels, HomeView } from "@/features/catalog";
import { homeMetadata } from "@/features/seo";
import { ListingLink } from "@/components/listing-link";
import type { Locale } from "@/i18n/routing";
import { getHomeSelection, getPublishedCategories } from "@/lib/content";

// The home page (spec §5 Home page): introduction, category tiles, the selection of up to eight
// available products and a link to the whole catalog. Keeps the language alternates incl.
// x-default (the only listing page with them in this step; sad §8 SEO metadata).

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Listing.meta" });
  return homeMetadata(locale, (key, values) => t(key, values));
}

export default async function HomePage({ params }: Params) {
  const { locale: raw } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Home" });

  return (
    <HomeView
      heading={t("heading")}
      intro={[t("intro1"), t("intro2")]}
      categoriesHeading={t("categories")}
      categories={getPublishedCategories(locale)}
      selectionHeading={t("selection")}
      selection={getHomeSelection(locale)}
      labels={await getCardLabels(locale)}
      Link={ListingLink}
      catalogLinkLabel={t("catalogLink")}
    />
  );
}
