import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import uk from "../../../messages/uk.json";
import type { Locale } from "@/i18n/routing";
import { getProductBySlug, type LocalizedProduct } from "@/lib/content";
import { SITE_URL } from "@/lib/site";
import { buildProductMetadata } from "./product-metadata";
import { LOCALE_SEGMENT } from "@/i18n/routing";

const messages = { uk, en };
const meta = (slug: string, locale: Locale, patch: Partial<LocalizedProduct> = {}) => {
  const product = { ...getProductBySlug(slug, locale)!, ...patch };
  const t = createTranslator({ locale, messages: messages[locale], namespace: "ProductPage" });
  return buildProductMetadata(product, locale, t);
};

const ogImages = (m: ReturnType<typeof buildProductMetadata>) =>
  ([] as unknown[]).concat(m.openGraph?.images ?? []) as { url: string; alt?: string }[];

describe("product page metadata (AC-11)", () => {
  for (const [locale, name] of [
    ["uk", "Демо: гаманець бі-фолд"],
    ["en", "Demo: bifold wallet"],
  ] as const) {
    it(`${locale}: title and description name the product and the brand`, () => {
      const m = meta("demo-bifold-wallet", locale);
      expect(m.title).toBe(`${name} — Pundyk Leathercraft`);
      expect(String(m.description)).toContain(name);
      expect(String(m.description)).toContain("Pundyk Leathercraft");
    });

    it(`${locale}: canonical and share card use the permanent address and the main photo`, () => {
      const m = meta("demo-bifold-wallet", locale);
      const url = `${SITE_URL}/${LOCALE_SEGMENT[locale]}/products/demo-bifold-wallet/`;
      expect(m.alternates?.canonical).toBe(url);
      expect(m.openGraph?.url).toBe(url);
      expect(ogImages(m)[0].url).toBe(`${SITE_URL}/images/products/demo-bifold-wallet-1.jpg`);
      expect(String(m.openGraph?.title)).toMatch(/1[\s,]?800/);
    });
  }

  it("the canonical depends only on locale and slug, not on name or price", () => {
    const a = meta("demo-bifold-wallet", "uk");
    const b = meta("demo-bifold-wallet", "uk", { title: "Нова назва", price: 2500 });
    expect(b.alternates?.canonical).toBe(a.alternates?.canonical);
    expect(b.title).toBe("Нова назва — Pundyk Leathercraft");
  });

  it("a sold-out product's share card has no price", () => {
    const m = meta("demo-sold-out-key-case", "uk");
    expect(String(m.openGraph?.title)).not.toMatch(/700|грн/);
    expect(String(m.openGraph?.description)).not.toMatch(/700|грн/);
    expect(String(m.openGraph?.title)).toContain("Продано");
  });
});
