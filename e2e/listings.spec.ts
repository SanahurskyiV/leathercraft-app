import fs from "node:fs";
import path from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { SEGMENT, type Locale } from "./locales";

// catalog-browsing listings on the built out/ (spec AC-01, AC-02, AC-03, AC-08, AC-14).
// Demo content: wallets (own photo, description) holds demo-card-holder (made to order),
// demo-bifold-wallet, demo-long-clutch (undated) and demo-sold-out-key-case; card-holders (no
// photo, no description, Ukrainian name only) holds demo-slim-card-holder (newest).

const readJson = (p: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), p), "utf8"));
const messages = { uk: readJson("messages/uk.json"), en: readJson("messages/en.json") };

const CATALOG_ORDER = [
  "demo-slim-card-holder",
  "demo-card-holder",
  "demo-bifold-wallet",
  "demo-long-clutch",
  "demo-sold-out-key-case",
];
const WALLETS_ORDER = ["demo-card-holder", "demo-bifold-wallet", "demo-long-clutch", "demo-sold-out-key-case"];
const CATEGORY_NAMES = { uk: ["Гаманці", "Картхолдери"], en: ["Wallets", "Картхолдери"] };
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

    const wallet = card(page, locale, "demo-bifold-wallet");
    await expect(wallet).toContainText(locale === "uk" ? "Демо: гаманець бі-фолд" : "Demo: bifold wallet");
    await expect(wallet).toContainText(t.ProductPage.availability.in_stock);
    await expect(wallet).toContainText(locale === "uk" ? /1\s?800\s*грн/ : /1,800/);
    await expect(wallet.locator("img")).toHaveAttribute("alt", /.+/);

    await expect(card(page, locale, "demo-card-holder")).toContainText(t.ProductPage.availability.made_to_order);

    const sold = card(page, locale, "demo-sold-out-key-case");
    await expect(sold).toContainText(t.ProductPage.availability.sold_out);
    await expect(sold).not.toContainText(locale === "uk" ? "грн" : "UAH");
    await expect(sold).not.toContainText("700");

    await wallet.click();
    await expect(page).toHaveURL(new RegExp(`/${SEGMENT[locale]}/products/demo-bifold-wallet/$`));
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
    await expect(tiles).toHaveCount(2);
    await expect(tiles.nth(0)).toHaveAttribute("href", `/${SEGMENT[locale]}/catalog/wallets/`);
    await expect(tiles.nth(1)).toHaveAttribute("href", `/${SEGMENT[locale]}/catalog/card-holders/`);
    for (const i of [0, 1]) await expect(tiles.nth(i).locator("img")).toHaveAttribute("alt", /.+/);
    await expect(main.getByRole("heading", { name: t.Home.selection })).toBeVisible();
    const selection = await cardSlugs(main);
    expect(selection).toEqual(CATALOG_ORDER.filter((s) => s !== "demo-sold-out-key-case"));
    expect(selection.length).toBeLessThanOrEqual(8);
    await expect(main.getByRole("link", { name: t.Home.catalogLink })).toHaveAttribute(
      "href",
      `/${SEGMENT[locale]}/catalog/`,
    );
  });

  test(`AC-03 (${locale}): a category page shows its name, description and only its cards`, async ({ page }) => {
    await page.goto(`/${SEGMENT[locale]}/catalog/wallets/`);
    const main = page.locator("main");
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(CATEGORY_NAMES[locale][0]);
    await expect(main).toContainText(locale === "uk" ? "Демо-категорія" : "Demo category");
    expect(await cardSlugs(main)).toEqual(WALLETS_ORDER);
    const row = main.getByRole("navigation", { name: t.Listing.categories });
    await expect(row.locator('[aria-current="page"]')).toHaveText(CATEGORY_NAMES[locale][0]);
  });

  test(`AC-14 (${locale}): the category row and tiles name every published category, Ukrainian-only names as is`, async ({
    page,
  }) => {
    await page.goto(`/${SEGMENT[locale]}/catalog/`);
    const row = page.locator("main").getByRole("navigation", { name: t.Listing.categories });
    await expect(row.getByRole("link")).toHaveText(CATEGORY_NAMES[locale]);
    await expect(row.locator("[aria-current]")).toHaveCount(0);
    await page.goto(`/${SEGMENT[locale]}/catalog/card-holders/`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Картхолдери");
    await expect(page.locator("main")).not.toContainText(locale === "uk" ? "Демо-категорія" : "Demo category");
  });

  test(`AC-08 (${locale}): the product page's category name opens that category's page`, async ({ page }) => {
    await page.goto(`/${SEGMENT[locale]}/products/demo-slim-card-holder/`);
    await page.locator("main").getByTestId("category").getByRole("link").click();
    await expect(page).toHaveURL(new RegExp(`/${SEGMENT[locale]}/catalog/card-holders/$`));
    expect(await cardSlugs(page.locator("main"))).toEqual(["demo-slim-card-holder"]);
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
