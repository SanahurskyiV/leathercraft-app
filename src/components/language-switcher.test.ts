import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import uk from "../../messages/uk.json";
import { LanguageSwitcherView } from "./language-switcher-view";

// The header's UA / EN switch (roadmap step 5): the current language as text, the other one as
// a link to the same page, marked with hreflang and lang and named in its own language.

function render(current: "uk" | "en", messages: typeof uk) {
  return renderToStaticMarkup(
    createElement(LanguageSwitcherView, {
      current,
      locales: ["uk", "en"],
      labels: { label: messages.Site.language, short: messages.Site.languageShort, names: messages.Site.languageName },
      renderLink: (locale, props) =>
        createElement("a", { ...props, href: `/${locale === "uk" ? "ua" : "en"}/products/x/` }),
    }),
  );
}

describe("LanguageSwitcherView", () => {
  it.each([
    ["uk", uk, "en", "EN", "English", "/en/products/x/"],
    ["en", en, "uk", "UA", "Українська", "/ua/products/x/"],
  ] as const)(
    "on a %s page links to the same page in the other language",
    (current, messages, other, short, name, href) => {
      const html = render(current, messages);
      expect(html).toContain(`<nav aria-label="${messages.Site.language}"`);
      const links = [...html.matchAll(/<a\b[^>]*>[^<]*<\/a>/g)].map((m) => m[0]);
      expect(links).toHaveLength(1);
      expect(links[0]).toContain(`href="${href}"`);
      expect(links[0]).toContain(`hrefLang="${other}"`);
      expect(links[0]).toContain(`lang="${other}"`);
      expect(links[0]).toContain(`aria-label="${name}"`);
      expect(links[0]).toMatch(new RegExp(`>${short}</a>$`));
      expect(links[0]).toMatch(/\bmin-h-11\b/);
    },
  );

  it("shows the current language as plain text marked aria-current", () => {
    expect(render("uk", uk)).toMatch(/<span aria-current="true" lang="uk"[^>]*>UA<\/span>/);
    expect(render("en", en)).toMatch(/<span aria-current="true" lang="en"[^>]*>EN<\/span>/);
  });

  it("uses the same short codes and language names in both message files", () => {
    expect(uk.Site.languageShort).toEqual(en.Site.languageShort);
    expect(uk.Site.languageName).toEqual(en.Site.languageName);
    expect(uk.Site.languageShort).toEqual({ uk: "UA", en: "EN" });
  });
});
