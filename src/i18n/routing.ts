import { defineRouting } from "next-intl/routing";

// ADR-0004: URLs are always locale-prefixed; Ukrainian is the primary locale.
// The locale code stays "uk" (BCP 47: <html lang>, hreflang, og:locale, content fields); only the
// URL segment of Ukrainian is "ua", because visitors read "/uk/" as the United Kingdom (ADR-0004
// amendment 2026-12-05). `prefixes` makes next-intl's Link and getPathname write /ua/…; the static
// export's [locale] folder holds the segment, so routes map it back with localeFromSegment.
export const routing = defineRouting({
  locales: ["uk", "en"],
  defaultLocale: "uk",
  localePrefix: { mode: "always", prefixes: { uk: "/ua", en: "/en" } },
});

export type Locale = (typeof routing.locales)[number];

/** The URL segment of each locale: /ua/… for Ukrainian, /en/… for English. */
export const LOCALE_SEGMENT: Record<Locale, string> = { uk: "ua", en: "en" };

/** Every URL segment, in locale order: the [locale] values generateStaticParams prebuilds. */
export const LOCALE_SEGMENTS = routing.locales.map((l) => LOCALE_SEGMENT[l]);

/** The locale a URL segment stands for, or undefined for an unknown segment (including "uk"). */
export function localeFromSegment(segment: string): Locale | undefined {
  return routing.locales.find((l) => LOCALE_SEGMENT[l] === segment);
}
