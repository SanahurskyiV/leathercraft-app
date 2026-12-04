import { defineRouting } from "next-intl/routing";

// ADR-0004: URLs are always locale-prefixed; Ukrainian is the primary locale.
export const routing = defineRouting({
  locales: ["uk", "en"],
  defaultLocale: "uk",
  localePrefix: "always",
});

export type Locale = (typeof routing.locales)[number];
