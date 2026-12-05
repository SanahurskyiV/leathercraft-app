import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ProductPage } from "@/features/catalog";
import { buildProductMetadata } from "@/features/seo";
import { routing, type Locale } from "@/i18n/routing";
import { getCategories, getProductBySlug, getProducts, getSiteSettings } from "@/lib/content";

// One prebuilt page per VISIBLE product × locale (ADR-0005 address: /<locale>/products/<slug>/).
// A hidden product gets no page, so its address is the site's not-found page (AC-05).

export const dynamicParams = false;

export function generateStaticParams({ params }: { params: { locale: string } }) {
  const locale = (routing.locales as readonly string[]).includes(params.locale)
    ? (params.locale as Locale)
    : routing.defaultLocale;
  return getProducts(locale).map((p) => ({ slug: p.slug }));
}

type Params = { params: Promise<{ locale: string; slug: string }> };

// Title, description, canonical and share card. No hreflang / JSON-LD in this step (sad §2).
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = raw as Locale;
  const product = getProductBySlug(slug, locale);
  if (!product) return {};
  const t = await getTranslations({ locale, namespace: "ProductPage" });
  return buildProductMetadata(product, locale, (key, values) => t(key, values));
}

export default async function ProductRoute({ params }: Params) {
  const { locale: raw, slug } = await params;
  const locale = raw as Locale;
  setRequestLocale(locale);

  const product = getProductBySlug(slug, locale);
  if (!product) notFound();

  const category = getCategories(locale).find((c) => c.slug === product.category);
  const settings = getSiteSettings(locale);

  return (
    <ProductPage
      product={product}
      locale={locale}
      category={category && { slug: category.slug, title: category.title }}
      giftWrapping={settings.giftWrapping}
      instagramHandle={settings.instagramHandle}
    />
  );
}
