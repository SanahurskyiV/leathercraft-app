import { notFound } from "next/navigation";
import { localeFromSegment, type Locale } from "./routing";

/** The locale of a route's [locale] segment ("ua" → "uk", "en" → "en"); an unknown segment is a
 *  not-found page. Routes call this instead of reading params.locale as a locale (ADR-0004). */
export function routeLocale(segment: string): Locale {
  const locale = localeFromSegment(segment);
  if (!locale) notFound();
  return locale;
}
