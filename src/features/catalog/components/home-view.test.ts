import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { LocalizedProduct, PublishedCategory } from "@/lib/content";
import { CategoryTiles } from "./category-tiles";
import { HomeView, type HomeViewProps } from "./home-view";
import type { CardLabels } from "./product-card";

// Home page (spec §5 Home page; AC-02, AC-13).

const TestLink = ({ href, className, children }: { href: string; className?: string; children?: ReactNode }) =>
  createElement("a", { href: `/ua${href}`, className }, children);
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
    expect(links(html)).toEqual(["/ua/catalog/wallets/", "/ua/catalog/card-holders/", "/ua/catalog/belts/"]);
    expect(imgs(html)).toHaveLength(3);
    expect(imgs(html)[0]).toContain('alt="Гаманці на столі"');
    expect(imgs(html)[1]).toContain('alt="Картхолдер"');
    expect(html).toContain("Ремені");
  });

  it("reserves the photo's space and loads only the first row eagerly", () => {
    expect(html).toMatch(/class="[^"]*\baspect-\[4\/5\]/);
    expect(imgs(html)[0]).not.toContain('loading="lazy"');
    expect(imgs(html)[2]).toContain('loading="lazy"');
  });

  it("shows no count of products", () => {
    expect(html.replace(/<[^>]*>/g, " ")).not.toMatch(/\d/);
  });
});

describe("HomeView", () => {
  const props = (selection: LocalizedProduct[]): HomeViewProps => ({
    eyebrow: "Шкіряні вироби ручної роботи",
    heading: "Один виріб.",
    headingAccent: "Одна пара рук.",
    intro: ["Шкіряні аксесуари ручної роботи.", "Тиснення імені й безкоштовне подарункове пакування."],
    ctaLabel: "Каталог",
    meta: ["Італійська шкіра", "Ручна робота"],
    photo: { src: "/images/brand/hero.jpg", alt: "Сумка й гаманець" },
    facts: [
      { label: "Матеріал", text: "Італійська шкіра" },
      { label: "Instagram", text: "@brand", href: "https://www.instagram.com/brand/" },
    ],
    categoriesHeading: "Категорії",
    categories,
    steps: {
      heading: "Як замовити",
      items: [
        { title: "Оберіть", text: "У каталозі." },
        { title: "Напишіть", text: "У Direct." },
        { title: "Отримайте", text: "Поштою." },
      ],
    },
    direct: { label: "Написати в Direct", handle: "brand", href: "https://ig.me/m/brand" },
    selectionHeading: "Нові й доступні",
    selection,
    labels,
    Link: TestLink,
    catalogLinkLabel: "Увесь каталог",
  });

  it("shows the hero, the tiles, the steps, the Direct strip, the selection and a catalog link (AC-02)", () => {
    const html = renderToStaticMarkup(createElement(HomeView, props([product("a"), product("b")])));
    const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1].replace(/<[^>]*>/g, "");
    expect(h1).toBe("Один виріб. Одна пара рук.");
    expect(html).toMatch(/class="[^"]*\bitalic\b[^"]*">Одна пара рук\./);
    expect(html).toContain("Тиснення імені");
    expect(html).toContain("Як замовити");
    expect(html).toContain("Нові й доступні");
    expect(links(html)).toEqual([
      "/ua/catalog/",
      "https://www.instagram.com/brand/",
      "/ua/catalog/wallets/",
      "/ua/catalog/card-holders/",
      "/ua/catalog/belts/",
      "https://ig.me/m/brand",
      "/ua/products/a/",
      "/ua/products/b/",
      "/ua/catalog/",
    ]);
  });

  it("leaves out the selection block and its heading when nothing is available (AC-13)", () => {
    const html = renderToStaticMarkup(createElement(HomeView, props([])));
    expect(html).not.toContain("Нові й доступні");
    expect(html).not.toContain('id="home-selection"');
    expect(links(html)).toEqual([
      "/ua/catalog/",
      "https://www.instagram.com/brand/",
      "/ua/catalog/wallets/",
      "/ua/catalog/card-holders/",
      "/ua/catalog/belts/",
      "https://ig.me/m/brand",
      "/ua/catalog/",
    ]);
  });

  it("gives the hero photo the high fetch priority and loads the tiles and cards below lazily", () => {
    const html = renderToStaticMarkup(createElement(HomeView, props([product("a")])));
    const photos = imgs(html);
    expect(photos[0]).toContain('alt="Сумка й гаманець"');
    expect(photos[0]).toMatch(/fetchpriority="high"/i);
    expect(photos.slice(1).some((i) => /fetchpriority="high"/i.test(i))).toBe(false);
    for (const img of photos.slice(1)) expect(img).toContain('loading="lazy"');
  });
});
