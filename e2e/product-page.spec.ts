import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

// Product page states (spec §5 AC-01, AC-05, AC-06, AC-07, AC-13) against the built out/.
// Demo content: demo-bifold-wallet (in stock, 3 photos, details), demo-card-holder (made to
// order, 14 days, embossing), demo-sold-out-key-case (sold out, price present in the file),
// demo-draft-passport-cover (hidden draft).

const out = path.join(process.cwd(), "out");

test("a page is built for every visible demo product in both locales, none for the hidden draft", () => {
  for (const locale of ["uk", "en"]) {
    for (const slug of ["demo-bifold-wallet", "demo-card-holder", "demo-sold-out-key-case"]) {
      expect(fs.existsSync(path.join(out, locale, "products", slug, "index.html")), `${locale}/${slug}`).toBe(true);
    }
    expect(fs.existsSync(path.join(out, locale, "products", "demo-draft-passport-cover"))).toBe(false);
  }
});

test("AC-01: in-stock product shows name, photos, price, label, details, gift wrapping", async ({ page }) => {
  await page.goto("/uk/products/demo-bifold-wallet/");
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Демо: гаманець бі-фолд");
  await expect(main.locator("img[alt]")).toHaveCount(3);
  await expect(main.getByTestId("price")).toHaveText(/1\s?800\s*грн/);
  await expect(main.getByTestId("availability")).toHaveText("В наявності");
  await expect(main).toContainText("рослинно-дубленої шкіри");
  await expect(main.getByTestId("detail-materials")).toContainText("Рослинно-дублена шкіра");
  await expect(main.getByTestId("detail-dimensions")).toContainText("11 × 9 × 1,5 см");
  await expect(main.getByTestId("detail-colors")).toContainText("Коньячний");
  await expect(main.getByTestId("detail-colors")).toContainText("Чорний");
  await expect(main.getByTestId("gift-wrapping")).toContainText("подарункове пакування");
  await expect(main.getByTestId("category")).toContainText("Гаманці");
  await expect(main.getByTestId("lead-time")).toHaveCount(0);
});

test("AC-01 (en): English interface and English fields", async ({ page }) => {
  await page.goto("/en/products/demo-bifold-wallet/");
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Demo: bifold wallet");
  await expect(main.getByTestId("availability")).toHaveText("In stock");
  await expect(main.getByTestId("price")).toContainText("1,800");
  await expect(main.getByTestId("detail-colors")).toContainText("Cognac");
  await expect(main.getByTestId("delivery")).toContainText(/Ukraine/);
});

test("AC-07: made-to-order product shows the label, the lead time and the embossing note", async ({ page }) => {
  await page.goto("/uk/products/demo-card-holder/");
  const main = page.locator("main");
  await expect(main.getByTestId("availability")).toHaveText("Під замовлення");
  await expect(main.getByTestId("lead-time")).toContainText("14 днів");
  await expect(main.getByTestId("embossing")).toBeVisible();
  await expect(main.getByTestId("price")).toBeVisible();

  await page.goto("/en/products/demo-card-holder/");
  await expect(page.locator("main").getByTestId("lead-time")).toHaveText(/ready in about 14 days/i);
});

test("AC-06: sold-out product keeps photos and description, drops price and notes", async ({ page }) => {
  await page.goto("/uk/products/demo-sold-out-key-case/");
  const main = page.locator("main");
  await expect(main.getByTestId("availability")).toHaveText("Продано");
  await expect(main.locator("img[alt]")).toHaveCount(1);
  await expect(main).toContainText("Ключниця на шість ключів");
  for (const id of ["price", "lead-time", "embossing", "gift-wrapping"]) {
    await expect(main.getByTestId(id), id).toHaveCount(0);
  }
  await expect(main).not.toContainText("700");
});

test("AC-13: no row, label or placeholder for empty details", async ({ page }) => {
  await page.goto("/uk/products/demo-card-holder/");
  const main = page.locator("main");
  for (const id of ["detail-materials", "detail-dimensions", "detail-colors"]) {
    await expect(main.getByTestId(id), id).toHaveCount(0);
  }
  await expect(main).not.toContainText("Матеріали");
  await expect(main).not.toContainText("Розміри");
  await expect(main).not.toContainText("Кольори");
});

test("AC-05: a hidden product's address is the site's not-found page with no trace of it", async ({ page }) => {
  for (const locale of ["uk", "en"]) {
    const response = await page.goto(`/${locale}/products/demo-draft-passport-cover/`);
    expect(response?.status()).toBe(404);
    await expect(page.locator("body")).not.toContainText("паспорт");
    await expect(page.locator("body")).not.toContainText("demo-draft");
  }
});
