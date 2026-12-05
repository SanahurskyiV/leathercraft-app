import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { LocalizedProduct, PublishedCategory } from "@/lib/content";
import { CategoryTiles } from "./category-tiles";
import { HomeView, type HomeViewProps } from "./home-view";
import type { CardLabels } from "./product-card";

// Home page (spec §5 Home page; AC-02, AC-13).

const TestLink = ({ href, className, children }: { href: string; className?: string; children?: ReactNode }) =>
  createElement("a", { href: `/uk${href}`, className }, children);
const links = (html: string) => [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map((m) => m[1]);
const imgs = (html: string) => [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
const labels: CardLabels = {
  availability: { in_stock: "В наявності", made_to_order: "Під замовлення", sold_out: "Продано" },
  price: (p) => `${p} грн`,
};
const categories: PublishedCategory[] = [
  { slug: "wallets", title: "Гаманці", photo: { src: "/images/categories/w.jpg", alt: "Гаманці на столі" } },
  { slug: "card-holders", title: "Картхолдери", photo: { src: "/images/products/c-1.jpg", alt: "Картхолдер" } },
  { slug: "belts", title: "Ремені", photo: { src: "/images/products/b-1.jpg", alt: "Ремінь" } },
];
const product = (slug: string) =>
  ({
    slug,
    title: slug,
    price: 100,
    availability: "in_stock",
    images: [{ src: `/x/${slug}.jpg`, alt: slug }],
  }) as LocalizedProduct;

describe("CategoryTiles", () => {
  const html = renderToStaticMarkup(createElement(CategoryTiles, { categories, Link: TestLink }));

  it("shows a tile per category in the given order, linking to its page, with its photo and name", () => {
    expect(links(html)).toEqual(["/uk/catalog/wallets/", "/uk/catalog/card-holders/", "/uk/catalog/belts/"]);
    expect(imgs(html)).toHaveLength(3);
    expect(imgs(html)[0]).toContain('alt="Гаманці на столі"');
    expect(imgs(html)[1]).toContain('alt="Картхолдер"');
    expect(html).toContain("Ремені");
  });

  it("reserves the photo's space and loads only the first row eagerly", () => {
    expect(html).toMatch(/class="[^"]*\baspect-square\b/);
    expect(imgs(html)[0]).not.toContain('loading="lazy"');
    expect(imgs(html)[2]).toContain('loading="lazy"');
  });

  it("shows no count of products", () => {
    expect(html.replace(/<[^>]*>/g, " ")).not.toMatch(/\d/);
  });
});

describe("HomeView", () => {
  const props = (selection: LocalizedProduct[]): HomeViewProps => ({
    heading: "Pundyk Leathercraft",
    intro: ["Шкіряні аксесуари ручної роботи.", "Тиснення імені й безкоштовне подарункове пакування."],
    categoriesHeading: "Категорії",
    categories,
    selectionHeading: "Нові й доступні",
    selection,
    labels,
    Link: TestLink,
    catalogLinkLabel: "Увесь каталог",
  });

  it("shows the introduction, the tiles, the selection and a link to the whole catalog (AC-02)", () => {
    const html = renderToStaticMarkup(createElement(HomeView, props([product("a"), product("b")])));
    expect(html).toMatch(/<h1\b[^>]*>Pundyk Leathercraft<\/h1>/);
    expect(html).toContain("Тиснення імені");
    expect(html).toContain("Нові й доступні");
    expect(links(html)).toEqual([
      "/uk/catalog/wallets/",
      "/uk/catalog/card-holders/",
      "/uk/catalog/belts/",
      "/uk/products/a/",
      "/uk/products/b/",
      "/uk/catalog/",
    ]);
  });

  it("leaves out the selection block and its heading when nothing is available (AC-13)", () => {
    const html = renderToStaticMarkup(createElement(HomeView, props([])));
    expect(html).not.toContain("Нові й доступні");
    expect(html).not.toMatch(/<ul\b[^>]*grid-cols-2 gap-x-4/);
    expect(html.match(/<section\b/g)).toHaveLength(1);
    expect(links(html)).toEqual([
      "/uk/catalog/wallets/",
      "/uk/catalog/card-holders/",
      "/uk/catalog/belts/",
      "/uk/catalog/",
    ]);
  });

  it("gives the first photo on the page (a tile) the high fetch priority, not a selection card", () => {
    const html = renderToStaticMarkup(createElement(HomeView, props([product("a")])));
    const photos = imgs(html);
    expect(photos[0]).toMatch(/fetchpriority="high"/i);
    expect(photos.slice(1).some((i) => /fetchpriority="high"/i.test(i))).toBe(false);
  });
});
