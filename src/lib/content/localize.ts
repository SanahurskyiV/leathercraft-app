import path from "node:path";
import type { Locale } from "@/i18n/routing";
import type { Localized } from "./schema";

/**
 * Root of the content tree; only src/lib/content/ reads it. `CONTENT_DIR` overrides it for the
 * listing-budgets CI job's generated fixture only (ADR-0005); production builds leave it unset.
 * Read on every call, so a test can point it at a fixture.
 */
export function contentDir(): string {
  return path.resolve(process.cwd(), process.env.CONTENT_DIR || "content");
}

/** The one place the en → uk fallback is applied. */
export function resolveLocalized(value: Localized, locale: Locale): string {
  return locale === "en" && value.en ? value.en : value.uk;
}
