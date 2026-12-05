// The URL segment of each locale (ADR-0004 amendment 2026-12-05): Ukrainian lives under /ua/,
// while its language code — <html lang>, hreflang — stays "uk".
export const SEGMENT = { uk: "ua", en: "en" } as const;
export type Locale = keyof typeof SEGMENT;
