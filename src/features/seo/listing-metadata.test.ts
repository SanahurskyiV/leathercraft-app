import fs from "node:fs";
import path from "node:path";
import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import uk from "../../../messages/uk.json";
import type { Locale } from "@/i18n/routing";
import { getPublishedCategory } from "@/lib/content";
import { SITE_URL } from "@/lib/site";
import { BRAND_PHOTO, buildListingMetadata, catalogMetadata, categoryMetadata, homeMetadata } from "./listing-metadata";
import { LOCALE_SEGMENT } from "@/i18n/routing";

// Listing share previews (spec §5 Share preview, sad §8 SEO metadata; AC-04).

const messages = { uk, en };
const t = (locale: Locale) => createTranslator({ locale, messages: messages[locale], namespace: "Listing.meta" });
const ogImages = (m: ReturnType<typeof buildListingMetadata>) =>
  ([] as unknown[]).concat(m.openGraph?.images ?? []) as { url: string; alt?: string }[];

describe("buildListingMetadata", () => {
  it("titles the page «<page name> — Pundyk Leathercraft» with an absolute canonical and preview photo", () => {
    const m = buildListingMetadata({
      pageName: "Гаманці",
      description: "Опис.",
      image: { src: "/images/categories/w.jpg", alt: "Гаманці" },
      path: "/catalog/wallets/",
      locale: "uk",
    });
    expect(m.title).toBe("Гаманці — Pundyk Leathercraft");
    expect(m.description).toBe("Опис.");
    expect(m.alternates?.canonical).toBe(`${SITE_URL}/ua/catalog/wallets/`);
    expect(m.openGraph?.url).toBe(`${SITE_URL}/ua/catalog/wallets/`);
    expect(m.openGraph?.title).toBe("Гаманці — Pundyk Leathercraft");
    expect(ogImages(m)).toEqual([{ url: `${SITE_URL}/images/categories/w.jpg`, alt: "Гаманці" }]);
  });

  it("adds no language alternates (roadmap step 6)", () => {
    const m = buildListingMetadata({
      pageName: "Catalog",
      description: "D.",
      image: { src: BRAND_PHOTO, alt: "Brand" },
      path: "/catalog/",
      locale: "en",
    });
    expect(m.alternates?.languages).toBeUndefined();
  });
});

describe("catalog page preview (AC-04)", () => {
  for (const locale of ["uk", "en"] as const) {
    it(`${locale}: uses the fixed brand photo and fixed texts`, () => {
      const m = catalogMetadata(locale, t(locale));
      expect(m.title).toBe(`${messages[locale].Listing.meta.catalogName} — Pundyk Leathercraft`);
      expect(m.description).toBe(messages[locale].Listing.meta.catalogDescription);
      expect(m.alternates?.canonical).toBe(`${SITE_URL}/${LOCALE_SEGMENT[locale]}/catalog/`);
      expect(ogImages(m)[0].url).toBe(`${SITE_URL}${BRAND_PHOTO}`);
    });
  }
});

describe("category page preview (AC-04)", () => {
  it("wallets: the category name with the brand, its own description and its own photo", () => {
    const m = categoryMetadata(getPublishedCategory("wallets", "en")!, "en", t("en"));
    expect(m.title).toBe("Wallets — Pundyk Leathercraft");
    expect(m.description).toBe("Demo category: leather wallets and card holders.");
    expect(m.alternates?.canonical).toBe(`${SITE_URL}/en/catalog/wallets/`);
    expect(ogImages(m)[0]).toEqual({
      url: `${SITE_URL}/images/categories/demo-wallets.jpg`,
      alt: "Leather wallets laid out on a table",
    });
  });

  it("card holders: the first listed product's main photo and a fixed description naming the category", () => {
    const m = categoryMetadata(getPublishedCategory("card-holders", "uk")!, "uk", t("uk"));
    expect(m.title).toBe("Картхолдери — Pundyk Leathercraft");
    expect(String(m.description)).toContain("Картхолдери");
    expect(ogImages(m)[0].url).toBe(`${SITE_URL}/images/products/demo-slim-card-holder-1.jpg`);
  });

  it("uses the Ukrainian name on English pages when the English one is empty", () => {
    const m = categoryMetadata(getPublishedCategory("card-holders", "en")!, "en", t("en"));
    expect(m.title).toBe("Картхолдери — Pundyk Leathercraft");
  });
});

describe("preview photos exist", () => {
  it("the brand photo is a file under public/", () => {
    expect(fs.existsSync(path.join(process.cwd(), "public", BRAND_PHOTO))).toBe(true);
  });
});

describe("home page preview (AC-04)", () => {
  for (const locale of ["uk", "en"] as const) {
    it(`${locale}: brand photo, fixed texts and language alternates incl. x-default`, () => {
      const m = homeMetadata(locale, t(locale));
      expect(m.title).toBe(`${messages[locale].Listing.meta.homeName} — Pundyk Leathercraft`);
      expect(m.description).toBe(messages[locale].Listing.meta.homeDescription);
      expect(m.alternates?.canonical).toBe(`${SITE_URL}/${LOCALE_SEGMENT[locale]}/`);
      expect(m.alternates?.languages).toEqual({
        uk: `${SITE_URL}/ua/`,
        en: `${SITE_URL}/en/`,
        "x-default": `${SITE_URL}/ua/`,
      });
      expect(ogImages(m)[0].url).toBe(`${SITE_URL}${BRAND_PHOTO}`);
    });
  }
});
