import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TextPage } from "@/features/pages";
import { textPageMetadata } from "@/features/seo";
import { routeLocale } from "@/i18n/route-locale";
import { getPage } from "@/lib/content";

// The «Доставка та оплата» page, linked from the footer: the owner's text from /admin (content/pages/delivery.json).

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const locale = routeLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "Listing.meta" });
  return textPageMetadata(getPage("delivery", locale), locale, (key, values) => t(key, values));
}

export default async function DeliveryPage({ params }: Params) {
  const locale = routeLocale((await params).locale);
  setRequestLocale(locale);
  const page = getPage("delivery", locale);
  return <TextPage title={page.title} body={page.body} />;
}
