import type { ReactNode } from "react";
import type { Metadata } from "next";
import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { SiteFooter } from "@/components/site-footer";
import { LanguageSwitcher } from "@/components/language-switcher";
import { SiteHeader } from "@/components/site-header";
import { Link } from "@/i18n/navigation";
import { LOCALE_SEGMENTS } from "@/i18n/routing";
import { footerPages } from "@/components/footer-pages";
import { routeLocale } from "@/i18n/route-locale";
import { getSiteSettings } from "@/lib/content";
import { SITE_INDEXABLE, SITE_URL } from "@/lib/site";
import { socialProfiles } from "@/lib/social";
import { fontVariables } from "../fonts";
import "../globals.css";

export const dynamicParams = false;

/** The logo's home link: locale-aware, without prefetching the home page's payload, which would
 *  compete with the product photo (the LCP element) for bandwidth on a slow connection. */
function HomeLink(props: { href: string; className?: string; children?: ReactNode }) {
  return <Link {...props} prefetch={false} />;
}

export function generateStaticParams() {
  return LOCALE_SEGMENTS.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = routeLocale((await params).locale);
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    metadataBase: new URL(SITE_URL),
    title: t("title"),
    description: t("description"),
    // pages inherit this unless they set robots themselves; none does
    ...(SITE_INDEXABLE ? {} : { robots: { index: false, follow: false } }),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const locale = routeLocale((await params).locale);
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Site" });
  // The header and footer fill {network} in per profile; messages are precompiled, so the
  // template is formatted with the placeholder kept rather than read raw.
  const socialProfileLabel = t("socialProfile", { network: "{network}" });
  const settings = getSiteSettings(locale);
  const { instagramHandle } = settings;
  // Only what the client components translate in the browser (the photo viewer and the Direct
  // handoff) goes into every page's payload, not the whole message file (page-weight budget).
  const { ProductPage } = (await getMessages({ locale })) as { ProductPage: AbstractIntlMessages };
  const clientMessages = { ProductPage: { handoff: ProductPage.handoff, viewer: ProductPage.viewer } };

  // Every page renders inside the shared frame (ADR-0004), filled from next-intl and the site
  // settings: the single Instagram handle comes from content/site.json only (spec AC-07).
  return (
    <html lang={locale} className={fontVariables}>
      <head>
        {/* The build's commit id: the freshness check compares it with the deployed commit. */}
        <meta name="commit" content={process.env.NEXT_PUBLIC_COMMIT_ID ?? "unknown"} />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <NextIntlClientProvider messages={clientMessages}>
          <SiteHeader
            brandName={t("brandName")}
            homeHref="/"
            HomeLink={HomeLink}
            catalogHref="/catalog/"
            catalogLabel={t("catalog")}
            socials={socialProfiles(settings)}
            socialLabel={t("social")}
            socialProfileLabel={socialProfileLabel}
            languageSwitcher={
              <LanguageSwitcher
                label={t("language")}
                short={{ uk: t("languageShort.uk"), en: t("languageShort.en") }}
                names={{ uk: t("languageName.uk"), en: t("languageName.en") }}
              />
            }
          />
          <div className="flex-1">{children}</div>
          <SiteFooter
            brandName={t("brandName")}
            instagramHandle={instagramHandle}
            profileLabel={t("profile")}
            blocks={[{ lang: locale, delivery: t("delivery"), pages: footerPages(locale, t("pages"), t) }]}
            socials={socialProfiles(settings)}
            socialLabel={t("social")}
            socialProfileLabel={socialProfileLabel}
          />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
