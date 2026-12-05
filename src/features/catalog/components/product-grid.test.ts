import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { LocalizedProduct } from "@/lib/content";
import { ProductCard, type CardLabels } from "./product-card";
import { EAGER_CARDS, ProductGrid } from "./product-grid";

// Product card and listing grid (spec §5 Product card, sad §8 Photos / No counts; AC-01, AC-12, AC-14).

const labels: CardLabels = {
  availability: { in_stock: "В наявності", made_to_order: "Під замовлення", sold_out: "Продано" },
  price: (price) => `${price} грн`,
};

const product = (slug: string, availability: LocalizedProduct["availability"], extra: Partial<LocalizedProduct> = {}) =>
  ({
    slug,
    title: `Товар ${slug}`,
    description: "Опис.",
    category: "wallets",
    price: 1800,
    availability,
    dateAdded: "2026-11-20",
    images: [
      { src: `/images/products/${slug}-1.jpg`, alt: `Фото ${slug}` },
      { src: `/images/products/${slug}-2.jpg`, alt: `Друге фото ${slug}` },
    ],
    colors: [],
    embossing: false,
    ...extra,
  }) as LocalizedProduct;

const TestLink = ({ href, className, children }: { href: string; className?: string; children?: ReactNode }) =>
  createElement("a", { href: `/uk${href}`, className }, children);

const card = (p: LocalizedProduct, eager = false) =>
  renderToStaticMarkup(createElement(ProductCard, { product: p, labels, Link: TestLink, eager }));
const imgs = (html: string) => [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
const links = (html: string) => [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map((m) => m[1]);

describe("ProductCard", () => {
  it("shows the main photo, name, availability and price; the whole card opens the product page (AC-01)", () => {
    const html = card(product("wallet", "in_stock"));
    expect(links(html)).toEqual(["/uk/products/wallet/"]);
    expect(html).toMatch(/^<a\b/);
    expect(imgs(html)).toHaveLength(1);
    expect(imgs(html)[0]).toContain('alt="Фото wallet"');
    expect(html).toContain("Товар wallet");
    expect(html).toContain("В наявності");
    expect(html).toContain("1800 грн");
  });

  it("shows «sold out» and no price on a sold-out card (AC-01, AC-12)", () => {
    const html = card(product("key-case", "sold_out", { price: 700 }));
    expect(html).toContain("Продано");
    expect(html).not.toContain("700");
    expect(html).not.toContain("грн");
  });

  it("shows the price on a made-to-order card", () => {
    expect(card(product("clutch", "made_to_order", { price: 2400 }))).toContain("2400 грн");
  });

  it("never renders the date added", () => {
    const html = card(product("wallet", "in_stock", { dateAdded: "2026-11-20" }));
    expect(html).not.toContain("2026-11-20");
    expect(html).not.toMatch(/2026/);
  });

  it("reserves the photo's space with a fixed aspect ratio", () => {
    expect(card(product("wallet", "in_stock"))).toMatch(/class="[^"]*\baspect-\[4\/5\]/);
  });

  it("loads the photo lazily unless asked to load it eagerly", () => {
    expect(imgs(card(product("wallet", "in_stock")))[0]).toContain('loading="lazy"');
    expect(imgs(card(product("wallet", "in_stock"), true))[0]).not.toContain('loading="lazy"');
  });
});

describe("ProductGrid", () => {
  const products = Array.from({ length: 7 }, (_, i) => product(`p${i}`, i === 6 ? "sold_out" : "in_stock"));
  const html = renderToStaticMarkup(createElement(ProductGrid, { products, labels, Link: TestLink }));

  it("renders the cards in the given order (AC-01, AC-14)", () => {
    expect(links(html)).toEqual(products.map((p) => `/uk/products/${p.slug}/`));
  });

  it("loads the first row eagerly, the first photo with high priority, and every other photo lazily", () => {
    const photos = imgs(html);
    expect(photos).toHaveLength(7);
    expect(photos[0]).toMatch(/fetchpriority="high"/i);
    for (const img of photos.slice(1)) expect(img).not.toMatch(/fetchpriority="high"/i);
    for (const img of photos.slice(0, EAGER_CARDS)) expect(img).not.toContain('loading="lazy"');
    for (const img of photos.slice(EAGER_CARDS)) expect(img).toContain('loading="lazy"');
  });

  it("gives the photos sizes that match the grid columns", () => {
    for (const img of imgs(html)) expect(img).toMatch(/sizes="[^"]*vw/);
  });

  it("renders a list and no count of products", () => {
    // React hoists a preload <link> per eager photo to <head>; the listing itself is a list.
    expect(html.replace(/^(<link\b[^>]*>)+/, "")).toMatch(/^<ul\b/);
    expect(html).not.toMatch(/>\s*7\s*</);
    expect(html.replace(/<[^>]*>/g, " ")).not.toMatch(/\b7\b/);
  });
});
