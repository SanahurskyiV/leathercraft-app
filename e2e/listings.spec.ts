import fs from "node:fs";
import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  IN_STOCK,
  MADE_TO_ORDER,
  ordered,
  priceText,
  publishedCategories,
  SOLD_OUT,
  text,
  visibleProducts,
} from "./catalog";
import { SEGMENT, type Locale } from "./locales";

// catalog-browsing listings on the built out/ (spec AC-01, AC-02, AC-03, AC-08, AC-14), checked
// against the owner's catalog in content/ (e2e/catalog.ts): orders follow the listing rule, the
// availability cases are whichever products have them.

const readJson = (p: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), p), "utf8"));
const messages = { uk: readJson("messages/uk.json"), en: readJson("messages/en.json") };

const CATALOG_ORDER = ordered(visibleProducts);
const inCategory = (slug: string) => visibleProducts.filter((p) => p.category === slug);
const categoryNames = (locale: Locale) => publishedCategories.map((c) => text(c.title, locale));
const EAGER_CARDS = 4;

const cardLinks = (scope: Locator) => scope.locator('a[href*="/products/"]');

async function cardSlugs(scope: Locator): Promise<string[]> {
  const hrefs = await cardLinks(scope).evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
  return hrefs.map((h) => h.replace(/^\/(ua|en)\/products\/([^/]+)\/$/, "$2"));
}

const card = (page: Page, locale: Locale, slug: string) =>
  page.locator("main").locator(`a[href="/${SEGMENT[locale]}/products/${slug}/"]`);

for (const locale of ["uk", "en"] as const) {
  const t = messages[locale];

  test(`AC-01 (${locale}): the catalog lists every visible product, available first, newest first`, async ({
    page,
  }) => {
    await page.goto(`/${SEGMENT[locale]}/catalog/`);
    const main = page.locator("main");
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Listing.catalogHeading);
    expect(await cardSlugs(main)).toEqual(CATALOG_ORDER);

    for (const product of [IN_STOCK, MADE_TO_ORDER, SOLD_OUT]) expect(product, "a product for each case").toBeDefined();
    const inStock = card(page, locale, IN_STOCK!.slug);
    await expect(inStock).toContainText(text(IN_STOCK!.title, locale));
    await expect(inStock).toContainText(t.ProductPage.availability.in_stock);
    await expect(inStock).toContainText(priceText(IN_STOCK!.price!, locale));
    await expect(inStock).toContainText(locale === "uk" ? "грн" : "UAH");
    await expect(inStock.locator("img")).toHaveAttribute("alt", /.+/);

    await expect(card(page, locale, MADE_TO_ORDER!.slug)).toContainText(t.ProductPage.availability.made_to_order);

    const sold = card(page, locale, SOLD_OUT!.slug);
    await expect(sold).toContainText(t.ProductPage.availability.sold_out);
    await expect(sold).not.toContainText(locale === "uk" ? "грн" : "UAH");
    await expect(sold).not.toContainText(priceText(SOLD_OUT!.price!, locale));

    await inStock.click();
    await expect(page).toHaveURL(new RegExp(`/${SEGMENT[locale]}/products/${IN_STOCK!.slug}/$`));
  });

  test(`AC-01 (${locale}): the first row of cards loads eagerly, the rest lazily`, async ({ page }) => {
    await page.goto(`/${SEGMENT[locale]}/catalog/`);
    const loading = await cardLinks(page.locator("main"))
      .locator("img")
      .evaluateAll((imgs) => imgs.map((i) => i.getAttribute("loading")));
    expect(loading.slice(0, EAGER_CARDS).every((l) => l !== "lazy")).toBe(true);
    expect(loading.slice(EAGER_CARDS).every((l) => l === "lazy")).toBe(true);
  });

  test(`AC-02 (${locale}): home shows the intro, tiles in owner order, the selection and the catalog link`, async ({
    page,
  }) => {
    await page.goto(`/${SEGMENT[locale]}/`);
    const main = page.locator("main");
    await expect(main).toContainText(t.Home.intro2);
    const tiles = main.locator('a[href*="/catalog/"]:has(img)');
    await expect(tiles).toHaveCount(publishedCategories.length);
    for (const [i, c] of publishedCategories.entries()) {
      await expect(tiles.nth(i)).toHaveAttribute("href", `/${SEGMENT[locale]}/catalog/${c.slug}/`);
      await expect(tiles.nth(i).locator("img")).toHaveAttribute("alt", /.+/);
    }
    await expect(main.getByRole("heading", { name: t.Home.selection })).toBeVisible();
    const selection = await cardSlugs(main);
    const available = new Set(visibleProducts.filter((p) => p.availability !== "sold_out").map((p) => p.slug));
    // One row of four (owner, 2026-12-11).
    expect(selection).toEqual(CATALOG_ORDER.filter((s) => available.has(s)).slice(0, 4));
    expect(selection.length).toBeLessThanOrEqual(4);
    await expect(main.getByRole("link", { name: t.Home.catalogLink })).toHaveAttribute(
      "href",
      `/${SEGMENT[locale]}/catalog/`,
    );
  });

  for (const category of publishedCategories) {
    test(`AC-03 (${locale}): the ${category.slug} page shows its name and only its cards, no description for now`, async ({
      page,
    }) => {
      const name = text(category.title, locale);
      await page.goto(`/${SEGMENT[locale]}/catalog/${category.slug}/`);
      const main = page.locator("main");
      await expect(main.getByRole("heading", { level: 1 })).toHaveText(name);
      // The h1 is hidden on screen: the category row names the page (owner, 2026-12-11).
      await expect(main.locator("h1")).toHaveClass("sr-only");
      expect(await cardSlugs(main)).toEqual(ordered(inCategory(category.slug)));
      const row = main.getByRole("navigation", { name: t.Listing.categories });
      await expect(row.locator('[aria-current="page"]')).toHaveText(name);
      await expect(main.locator("h1 + p")).toHaveCount(0);
    });
  }

  test(`AC-14 (${locale}): the category row names every published category in that language`, async ({ page }) => {
    await page.goto(`/${SEGMENT[locale]}/catalog/`);
    const row = page.locator("main").getByRole("navigation", { name: t.Listing.categories });
    await expect(row.getByRole("link")).toHaveText(categoryNames(locale));
    await expect(row.locator("[aria-current]")).toHaveCount(0);
  });

  test(`AC-08 (${locale}): the product page's category name opens that category's page`, async ({ page }) => {
    const product = visibleProducts.find((p) => p.category === "medium")!;
    await page.goto(`/${SEGMENT[locale]}/products/${product.slug}/`);
    await page.locator("main").getByTestId("category").getByRole("link").click();
    await expect(page).toHaveURL(new RegExp(`/${SEGMENT[locale]}/catalog/medium/$`));
    expect(await cardSlugs(page.locator("main"))).toEqual(ordered(inCategory("medium")));
  });
}

test("AC-14: the English catalog keeps the Ukrainian card order", async ({ page }) => {
  await page.goto("/ua/catalog/");
  const uk = await cardSlugs(page.locator("main"));
  await page.goto("/en/catalog/");
  expect(await cardSlugs(page.locator("main"))).toEqual(uk);
  await expect(page.locator("main")).toContainText(messages.en.ProductPage.availability.in_stock);
});

test("every visible product's address is linked from the catalog page", async ({ page }) => {
  const out = path.join(process.cwd(), "out", "ua", "products");
  const built = fs.readdirSync(out, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith("__"));
  await page.goto("/ua/catalog/");
  expect((await cardSlugs(page.locator("main"))).sort()).toEqual(built.map((d) => d.name).sort());
});
