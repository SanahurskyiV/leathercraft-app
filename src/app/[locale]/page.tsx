import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCardLabels, HomeView } from "@/features/catalog";
import { homeMetadata } from "@/features/seo";
import { ListingLink } from "@/components/listing-link";
import { routeLocale } from "@/i18n/route-locale";
import { getHomeSelection, getPublishedCategories, getSiteSettings } from "@/lib/content";
import { directUrl, profileUrl } from "@/lib/instagram";

// The home page (catalog-browsing spec §5 Home page; warm-sand spec §5): the hero (rail + photo),
// category tiles, how to order, the Direct strip, the selection of up to eight available products
// and a link to the whole catalog. Keeps the language alternates incl.
// x-default (the only listing page with them in this step; sad §8 SEO metadata).

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const locale = routeLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "Listing.meta" });
  return homeMetadata(locale, (key, values) => t(key, values));
}

/** The home hero photo: a demo studio shot until the owner's photo replaces it (warm-sand §8). */
const HERO_PHOTO = "/images/brand/demo-hero.jpg";

export default async function HomePage({ params }: Params) {
  const locale = routeLocale((await params).locale);
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Home" });
  const ts = await getTranslations({ locale, namespace: "Site" });
  const { instagramHandle } = getSiteSettings(locale);

  return (
    <HomeView
      eyebrow={t("eyebrow")}
      heading={t("heading")}
      headingAccent={t("headingAccent")}
      intro={[t("intro1"), t("intro2")]}
      ctaLabel={t("heroCta")}
      meta={[t("meta1"), t("meta2"), t("meta3")]}
      photo={{ src: HERO_PHOTO, alt: t("photoAlt") }}
      facts={[
        { label: t("factMaterialLabel"), text: t("factMaterial") },
        { label: t("factServicesLabel"), text: t("factServices") },
        { label: t("factDeliveryLabel"), text: ts("delivery") },
        { label: ts("instagram"), text: `@${instagramHandle}`, href: profileUrl(instagramHandle) },
      ]}
      categoriesHeading={t("categories")}
      categories={getPublishedCategories(locale)}
      steps={{
        heading: t("stepsHeading"),
        items: [
          { title: t("step1Title"), text: t("step1Text") },
          { title: t("step2Title"), text: t("step2Text") },
          { title: t("step3Title"), text: t("step3Text") },
        ],
      }}
      direct={{ label: t("directStrip"), handle: instagramHandle, href: directUrl(instagramHandle) }}
      selectionHeading={t("selection")}
      selection={getHomeSelection(locale)}
      labels={await getCardLabels(locale)}
      Link={ListingLink}
      catalogLinkLabel={t("catalogLink")}
    />
  );
}
