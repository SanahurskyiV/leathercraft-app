import { LOCALE_SEGMENT, type Locale } from "@/i18n/routing";

// The footer's links to the text pages (content/pages/*), in one language: the locale layout
// passes its own language, the bilingual 404 both.

type LinkKey = "deliveryLink" | "aboutLink";

const PAGES: { slug: string; key: LinkKey }[] = [
  { slug: "delivery", key: "deliveryLink" },
  { slug: "about", key: "aboutLink" },
];

export function footerPages(locale: Locale, label: string, t: (key: LinkKey) => string) {
  return {
    label,
    links: PAGES.map(({ slug, key }) => ({ href: `/${LOCALE_SEGMENT[locale]}/${slug}/`, label: t(key) })),
  };
}
