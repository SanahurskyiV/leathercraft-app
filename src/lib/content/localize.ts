import path from "node:path";
import type { Locale } from "@/i18n/routing";
import type { Localized } from "./schema";

/** Root of the content tree; only src/lib/content/ reads it. */
export const CONTENT_DIR = path.join(process.cwd(), "content");

/** The one place the en → uk fallback is applied. */
export function resolveLocalized(value: Localized, locale: Locale): string {
  return locale === "en" && value.en ? value.en : value.uk;
}
