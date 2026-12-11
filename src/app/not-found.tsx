import type { Metadata } from "next";
import { createTranslator } from "next-intl";
import en from "../../messages/en.json";
import uk from "../../messages/uk.json";
import { footerPages } from "@/components/footer-pages";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getSiteSettings } from "@/lib/content";
import { socialProfiles } from "@/lib/social";
import { fontVariables } from "./fonts";
import "./globals.css";

// Global 404 (exported as out/404.html): hidden products and unknown addresses land here.
// It cannot use next-intl or know the visitor's language, so it renders the shared frame
// (ADR-0004) with both message files imported directly — the documented bilingual exception to
// the per-language rule — and plain links (no locale-aware Link). Nothing here names a product.

// A title in both languages (WCAG 2.4.2: the tab names the page), built from the message files.
// Next adds robots noindex to a not-found view by itself.
export const metadata: Metadata = {
  title: `${uk.NotFound.heading} · ${en.NotFound.heading} — ${uk.Site.brandName}`,
};

export default function GlobalNotFound() {
  const settings = getSiteSettings("uk");
  const { instagramHandle } = settings;
  // Precompiled at build time: a message with an argument is formatted, never read raw.
  const socialProfileLabel = createTranslator({ locale: "uk", messages: uk })("Site.socialProfile", {
    network: "{network}",
  });
  return (
    <html lang="uk" className={fontVariables}>
      <body className="flex min-h-screen flex-col antialiased">
        <SiteHeader
          brandName={uk.Site.brandName}
          homeHref="/ua/"
          catalogHref="/ua/catalog/"
          catalogLabel={uk.Site.catalog}
          socials={socialProfiles(settings)}
          socialLabel={uk.Site.social}
          socialProfileLabel={socialProfileLabel}
        />
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-8 px-5 py-24 text-center md:py-36">
          <p aria-hidden="true" className="font-serif text-7xl text-accent md:text-8xl">
            404
          </p>
          <h1 className="flex flex-col gap-2 font-serif text-4xl font-medium tracking-tight text-accent md:text-5xl">
            <span>{uk.NotFound.heading}</span>{" "}
            <span lang="en" className="font-serif-italic text-3xl font-normal text-muted-foreground italic md:text-4xl">
              {en.NotFound.heading}
            </span>
          </h1>
        </main>
        <SiteFooter
          brandName={uk.Site.brandName}
          instagramHandle={instagramHandle}
          profileLabel={uk.Site.profile}
          socials={socialProfiles(settings)}
          socialLabel={uk.Site.social}
          socialProfileLabel={socialProfileLabel}
          blocks={[
            {
              lang: "uk",
              delivery: uk.Site.delivery,
              home: { href: "/ua/", label: uk.NotFound.back },
              pages: footerPages("uk", uk.Site.pages, (key) => uk.Site[key]),
            },
            {
              lang: "en",
              delivery: en.Site.delivery,
              home: { href: "/en/", label: en.NotFound.back },
              pages: footerPages("en", en.Site.pages, (key) => en.Site[key]),
            },
          ]}
        />
      </body>
    </html>
  );
}
