import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import uk from "../../../messages/uk.json";
import LocaleNotFound from "./not-found";
import { LOCALE_SEGMENT } from "@/i18n/routing";

// The per-language "page not found" view (visual-identity AC-05, ux-flows SCR-03; review
// 2026-12-05 F5). The locale layout wraps it in the shared header and footer, so it brings its
// own content only: the heading and a way back home, in the current language alone, and nothing
// that names a product. The static export never emits it as a file (every hidden or unknown
// address reaches the site-wide view), so this render test is its only check.

function render(locale: "uk" | "en") {
  const messages = locale === "uk" ? uk : en;
  return renderToStaticMarkup(
    // The provider's props type requires children, so they go in the props object here.
    // eslint-disable-next-line react/no-children-prop
    createElement(NextIntlClientProvider, { locale, messages, children: createElement(LocaleNotFound) }),
  );
}

describe.each([
  ["uk", uk, en],
  ["en", en, uk],
] as const)("LocaleNotFound in %s", (locale, own, other) => {
  const html = render(locale);

  it("shows the heading and the way home in its own language only", () => {
    expect(html).toContain(own.NotFound.heading);
    expect(html).toContain(own.NotFound.back);
    expect(html).not.toContain(other.NotFound.heading);
  });

  it("leads home within the current language", () => {
    expect([...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map((m) => m[1])).toEqual([`/${LOCALE_SEGMENT[locale]}`]);
  });

  it("renders no header or footer of its own: the locale layout's frame is the only one", () => {
    expect(html).not.toMatch(/<header\b|<footer\b/);
  });

  it("names no product", () => {
    expect(html).not.toMatch(/products\/|demo-/);
  });
});
