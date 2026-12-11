import fs from "node:fs";
import path from "node:path";
import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import uk from "../../../messages/uk.json";
import type { Locale } from "@/i18n/routing";
import { getPublishedCategory } from "@/lib/content";
import { useDemoCatalog } from "@/lib/content/__fixtures__/demo-catalog";
import { SITE_URL } from "@/lib/site";
import {
  BRAND_PHOTO,
  buildListingMetadata,
  catalogMetadata,
  categoryMetadata,
  homeMetadata,
  textPageMetadata,
} from "./listing-metadata";
import { LOCALE_SEGMENT } from "@/i18n/routing";

// Listing share previews (spec §5 Share preview, sad §8 SEO metadata; AC-04).

const messages = { uk, en };
const t = (locale: Locale) => createTranslator({ locale, messages: messages[locale], namespace: "Listing.meta" });
const ogImages = (m: ReturnType<typeof buildListingMetadata>) =>
  ([] as unknown[]).concat(m.openGraph?.images ?? []) as { url: string; alt?: string }[];

describe("buildListingMetadata", () => {
  it("titles the page «<page name> — Pundyk Leathercraft» with an absolute canonical and preview photo", () => {
    const m = buildListingMetadata({
      pageName: "Великі сумки",
      description: "Опис.",
      image: { src: "/images/categories/w.jpg", alt: "Великі сумки" },
      path: "/catalog/large/",
      locale: "uk",
    });
    expect(m.title).toBe("Великі сумки — Pundyk Leathercraft");
    expect(m.description).toBe("Опис.");
    expect(m.alternates?.canonical).toBe(`${SITE_URL}/ua/catalog/large/`);
    expect(m.openGraph?.url).toBe(`${SITE_URL}/ua/catalog/large/`);
    expect(m.openGraph?.title).toBe("Великі сумки — Pundyk Leathercraft");
    expect(ogImages(m)).toEqual([{ url: `${SITE_URL}/images/categories/w.jpg`, alt: "Великі сумки" }]);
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
  it("large bags: the category name with the brand, a fixed description naming it (no own one for now) and its own photo", () => {
    const m = categoryMetadata(getPublishedCategory("large", "en")!, "en", t("en"));
    expect(m.title).toBe("Large bags — Pundyk Leathercraft");
    expect(m.description).toBe("Large bags, handmade by Pundyk Leathercraft. Purchase via Instagram.");
    expect(m.alternates?.canonical).toBe(`${SITE_URL}/en/catalog/large/`);
    expect(ogImages(m)[0]).toEqual({
      url: `${SITE_URL}/images/categories/large-bags.jpg`,
      alt: "A chocolate tote bag on orange velvet",
    });
  });

  it("medium bags: the first listed product's main photo and a fixed description naming the category", () => {
    const m = categoryMetadata(getPublishedCategory("medium", "uk")!, "uk", t("uk"));
    expect(m.title).toBe("Середні сумки — Pundyk Leathercraft");
    expect(String(m.description)).toContain("Середні сумки");
    expect(ogImages(m)[0].url).toBe(`${SITE_URL}/images/products/leopard-baguette-1.jpg`);
  });
});

describe("category page preview over the edge-case catalog (AC-14)", () => {
  useDemoCatalog();

  it("uses the Ukrainian name on English pages when the English one is empty", () => {
    const m = categoryMetadata(getPublishedCategory("medium", "en")!, "en", t("en"));
    expect(m.title).toBe("Середні сумки — Pundyk Leathercraft");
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

describe("textPageMetadata", () => {
  it("gives a footer page its own title and description, a canonical and the language alternates", () => {
    const m = textPageMetadata({ slug: "delivery", title: "Доставка та оплата", description: "Умови." }, "uk", t("uk"));
    expect(m.title).toBe("Доставка та оплата — Pundyk Leathercraft");
    expect(m.description).toBe("Умови.");
    expect(m.alternates?.canonical).toBe(`${SITE_URL}/ua/delivery/`);
    expect(m.alternates?.languages).toEqual({
      uk: `${SITE_URL}/ua/delivery/`,
      en: `${SITE_URL}/en/delivery/`,
      "x-default": `${SITE_URL}/ua/delivery/`,
    });
    expect(ogImages(m)[0].url).toBe(`${SITE_URL}${BRAND_PHOTO}`);
  });
});
