import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import uk from "../../../messages/uk.json";
import type { Locale } from "@/i18n/routing";
import { SITE_URL } from "@/lib/site";
import { buildReadyMessage } from "./ready-message";
import { LOCALE_SEGMENT } from "@/i18n/routing";

const messages = { uk, en };
const t = (locale: Locale) =>
  createTranslator({ locale, messages: messages[locale], namespace: "ProductPage.message" });

const titles = { uk: "Демо: дорожня сумка", en: "Demo: weekender bag" };
const states = ["in_stock", "made_to_order", "sold_out"] as const;

describe("ready Direct message", () => {
  for (const locale of ["uk", "en"] as const) {
    for (const availability of states) {
      for (const embossing of [false, true]) {
        it(`${locale} · ${availability} · embossing ${embossing ? "on" : "off"}`, () => {
          const message = buildReadyMessage(
            { title: titles[locale], slug: "demo-weekender", locale, availability, embossing },
            t(locale),
          );
          expect(message).toContain(titles[locale]);
          expect(message).toContain(`${SITE_URL}/${LOCALE_SEGMENT[locale]}/products/demo-weekender/`);

          const invitesInitials = embossing && availability !== "sold_out";
          const initials = locale === "uk" ? /ініціал/i : /initials/i;
          expect(initials.test(message)).toBe(invitesInitials);

          const intent = {
            uk: { in_stock: /купити/, made_to_order: /замовити/, sold_out: /схож/ },
            en: { in_stock: /buy/, made_to_order: /order/, sold_out: /similar/ },
          }[locale][availability];
          expect(message).toMatch(intent);
        });
      }
    }
  }

  it("keeps a title with quotes and angle brackets as plain text", () => {
    const title = `Гаманець "Класика" <міні>`;
    const message = buildReadyMessage(
      { title, slug: "x", locale: "uk", availability: "in_stock", embossing: false },
      t("uk"),
    );
    expect(message).toContain(title);
  });
});
