import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { LocalizedProduct } from "@/lib/content";
import { CatalogView } from "./catalog-view";
import { CategoryRow } from "./category-row";
import { EmptyCatalogNote } from "./empty-catalog-note";
import type { CardLabels } from "./product-card";

// Catalog page (spec §5 Catalog page, Navigation; AC-01, AC-14).

const TestLink = ({ href, className, children, ...rest }: { href: string; className?: string; children?: ReactNode }) =>
  createElement("a", { href: `/en${href}`, className, ...rest }, children);
const links = (html: string) => [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map((m) => m[1]);
const labels: CardLabels = {
  availability: { in_stock: "In stock", made_to_order: "Made to order", sold_out: "Sold out" },
  price: (p) => `UAH ${p}`,
};
const categories = [
  { slug: "wallets", title: "Wallets" },
  { slug: "card-holders", title: "Картхолдери" },
];
const product = (slug: string) =>
  ({
    slug,
    title: slug,
    price: 100,
    availability: "in_stock",
    images: [{ src: `/images/products/${slug}.jpg`, alt: slug }],
  }) as LocalizedProduct;

describe("CategoryRow", () => {
  it("links every published category in the given order, inside a labelled navigation", () => {
    const html = renderToStaticMarkup(createElement(CategoryRow, { categories, Link: TestLink, label: "Categories" }));
    expect(html).toMatch(/^<nav\b[^>]*aria-label="Categories"/);
    expect(links(html)).toEqual(["/en/catalog/wallets/", "/en/catalog/card-holders/"]);
    expect(html).toContain("Картхолдери");
    expect(html).not.toContain("aria-current");
  });

  it("marks the current category", () => {
    const html = renderToStaticMarkup(
      createElement(CategoryRow, { categories, current: "card-holders", Link: TestLink, label: "Categories" }),
    );
    expect(html).toMatch(/<a\b[^>]*href="\/en\/catalog\/card-holders\/"[^>]*aria-current="page"/);
    expect(html.match(/aria-current/g)).toHaveLength(1);
  });

  it("gives every link a touch target of at least 44 px", () => {
    const html = renderToStaticMarkup(createElement(CategoryRow, { categories, Link: TestLink, label: "Categories" }));
    for (const [a] of html.matchAll(/<a\b[^>]*>/g)) expect(a).toMatch(/\bmin-h-11\b/);
  });
});

describe("EmptyCatalogNote", () => {
  it("says new items are coming and links to the brand's Instagram profile", () => {
    const html = renderToStaticMarkup(
      createElement(EmptyCatalogNote, {
        text: "New items are coming.",
        linkLabel: "Follow us",
        instagramHandle: "brand_1",
      }),
    );
    expect(html).toContain("New items are coming.");
    expect(links(html)).toEqual(["https://www.instagram.com/brand_1/"]);
  });
});

describe("CatalogView", () => {
  const view = (products: LocalizedProduct[]) =>
    renderToStaticMarkup(
      createElement(CatalogView, {
        heading: "Catalog",
        categories,
        categoriesLabel: "Categories",
        products,
        labels,
        Link: TestLink,
        empty: { text: "New items are coming.", linkLabel: "Follow us", instagramHandle: "brand_1" },
      }),
    );

  it("shows the heading, the category row and every product card in the given order (AC-01)", () => {
    const html = view([product("b"), product("a")]);
    expect(html).toMatch(/<h1\b[^>]*>Catalog<\/h1>/);
    expect(/<h1\b[^>]*class="([^"]*)"/.exec(html)?.[1].split(/\s+/)).not.toContain("lowercase");
    expect(links(html)).toEqual([
      "/en/catalog/wallets/",
      "/en/catalog/card-holders/",
      "/en/products/b/",
      "/en/products/a/",
    ]);
    expect(html).not.toContain("New items are coming.");
  });

  it("shows the empty-catalog note instead of an empty list when no product is visible", () => {
    const html = view([]);
    expect(html).toContain("New items are coming.");
    expect(html).not.toMatch(/<ul\b[^>]*grid-cols/);
    expect(links(html).some((h) => h.includes("/products/"))).toBe(false);
    expect(html).toContain("https://www.instagram.com/brand_1/");
  });
});

describe("CatalogView on a category page (AC-03)", () => {
  const render = (description?: string) =>
    renderToStaticMarkup(
      createElement(CatalogView, {
        heading: "Wallets",
        description,
        categories,
        currentCategory: "wallets",
        categoriesLabel: "Categories",
        products: [product("w1")],
        labels,
        Link: TestLink,
      }),
    );

  it("shows the category name, its description and marks it in the row", () => {
    const html = render("Leather wallets.");
    expect(html).toMatch(/<h1\b[^>]*>Wallets<\/h1>/);
    expect(html).toContain("Leather wallets.");
    expect(html).toMatch(/href="\/en\/catalog\/wallets\/"[^>]*aria-current="page"/);
  });

  it("shows the category name in lower case, like the category row, keeping its capital in the text", () => {
    expect(/<h1\b[^>]*class="([^"]*)"/.exec(render())?.[1].split(/\s+/)).toContain("lowercase");
  });

  it("leaves no description element when the owner wrote none", () => {
    const html = render(undefined);
    expect(html.match(/<p\b/g) ?? []).toHaveLength(0);
  });
});
