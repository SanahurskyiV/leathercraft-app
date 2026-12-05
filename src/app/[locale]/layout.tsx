import type { ReactNode } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getSiteSettings } from "@/lib/content";
import { SITE_URL } from "@/lib/site";
import { fontVariables } from "../fonts";
import "../globals.css";

export const dynamicParams = false;

/** The logo's home link: locale-aware, without prefetching the home page's payload, which would
 *  compete with the product photo (the LCP element) for bandwidth on a slow connection. */
function HomeLink(props: { href: string; className?: string; children?: ReactNode }) {
  return <Link {...props} prefetch={false} />;
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    metadataBase: new URL(SITE_URL),
    title: t("title"),
    description: t("description"),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Site" });
  const { instagramHandle } = getSiteSettings(locale);

  // Every page renders inside the shared frame (ADR-0004), filled from next-intl and the site
  // settings: the single Instagram handle comes from content/site.json only (spec AC-07).
  return (
    <html lang={locale} className={fontVariables}>
      <head>
        {/* The build's commit id: the freshness check compares it with the deployed commit. */}
        <meta name="commit" content={process.env.NEXT_PUBLIC_COMMIT_ID ?? "unknown"} />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <NextIntlClientProvider>
          <SiteHeader
            brandName={t("brandName")}
            homeHref="/"
            HomeLink={HomeLink}
            catalogHref="/catalog/"
            catalogLabel={t("catalog")}
            instagramHandle={instagramHandle}
            instagramLabel={t("instagram")}
            profileLabel={t("profile")}
          />
          <div className="flex-1">{children}</div>
          <SiteFooter
            brandName={t("brandName")}
            instagramHandle={instagramHandle}
            profileLabel={t("profile")}
            blocks={[{ lang: locale, delivery: t("delivery") }]}
          />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
