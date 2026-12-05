import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { SEGMENT } from "./locales";

// Product page states (spec §5 AC-01, AC-05, AC-06, AC-07, AC-13) against the built out/.
// Demo content: demo-bifold-wallet (in stock, 3 photos, details), demo-card-holder (made to
// order, 14 days, embossing), demo-sold-out-key-case (sold out, price present in the file),
// demo-draft-passport-cover (hidden draft), demo-long-clutch (in stock, portrait photo, long name).

const out = path.join(process.cwd(), "out");

test("a page is built for every visible demo product in both locales, none for the hidden draft", () => {
  for (const locale of ["uk", "en"] as const) {
    for (const slug of ["demo-bifold-wallet", "demo-card-holder", "demo-sold-out-key-case", "demo-long-clutch"]) {
      expect(fs.existsSync(path.join(out, SEGMENT[locale], "products", slug, "index.html")), `${locale}/${slug}`).toBe(
        true,
      );
    }
    expect(fs.existsSync(path.join(out, SEGMENT[locale], "products", "demo-draft-passport-cover"))).toBe(false);
  }
});

test("AC-01: in-stock product shows name, photos, price, label, details, gift wrapping", async ({ page }) => {
  await page.goto("/ua/products/demo-bifold-wallet/");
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
  await page.goto("/ua/products/demo-card-holder/");
  const main = page.locator("main");
  await expect(main.getByTestId("availability")).toHaveText("Під замовлення");
  await expect(main.getByTestId("lead-time")).toContainText("14 днів");
  await expect(main.getByTestId("embossing")).toBeVisible();
  await expect(main.getByTestId("price")).toBeVisible();

  await page.goto("/en/products/demo-card-holder/");
  await expect(page.locator("main").getByTestId("lead-time")).toHaveText(/ready in about 14 days/i);
});

test("AC-06: sold-out product keeps photos and description, drops price and notes", async ({ page }) => {
  await page.goto("/ua/products/demo-sold-out-key-case/");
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
  await page.goto("/ua/products/demo-card-holder/");
  const main = page.locator("main");
  for (const id of ["detail-materials", "detail-dimensions", "detail-colors"]) {
    await expect(main.getByTestId(id), id).toHaveCount(0);
  }
  await expect(main).not.toContainText("Матеріали");
  await expect(main).not.toContainText("Розміри");
  await expect(main).not.toContainText("Кольори");
});

test("AC-05: a hidden product's address is the site's not-found page with no trace of it", async ({ page }) => {
  for (const locale of ["uk", "en"] as const) {
    const response = await page.goto(`/${SEGMENT[locale]}/products/demo-draft-passport-cover/`);
    expect(response?.status()).toBe(404);
    await expect(page.locator("body")).not.toContainText("паспорт");
    await expect(page.locator("body")).not.toContainText("demo-draft");
  }
});

const visible = ["demo-bifold-wallet", "demo-card-holder", "demo-sold-out-key-case", "demo-long-clutch"];

for (const locale of ["uk", "en"] as const) {
  test(`every gallery photo has a non-empty alt and every page has the handoff (${locale})`, async ({ page }) => {
    for (const slug of visible) {
      await page.goto(`/${SEGMENT[locale]}/products/${slug}/`);
      const imgs = page.locator("main img");
      const count = await imgs.count();
      expect(count, slug).toBeGreaterThan(0);
      for (let i = 0; i < count; i++) {
        expect((await imgs.nth(i).getAttribute("alt"))?.trim(), `${slug} img ${i}`).toBeTruthy();
      }
      await expect(page.getByTestId("direct-handoff"), slug).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
    }
  });
}

test("AC-07 (en): English interface on a made-to-order page", async ({ page }) => {
  await page.goto("/en/products/demo-card-holder/");
  const main = page.locator("main");
  await expect(main.getByTestId("availability")).toHaveText("Made to order");
  await expect(main.getByTestId("embossing")).toContainText(/embossing/i);
  await expect(main.getByTestId("ready-message")).toContainText("order “Demo: card holder”");
  await expect(main.getByTestId("ready-message")).toContainText("Initials for embossing");
  await expect(main.getByRole("button", { name: "Copy message" })).toBeVisible();
});

test("AC-06 (en): sold-out action asks about a similar item", async ({ page }) => {
  await page.goto("/en/products/demo-sold-out-key-case/");
  const main = page.locator("main");
  await expect(main.getByTestId("availability")).toHaveText("Sold out");
  await expect(main.getByRole("link", { name: "Ask about a similar item" })).toBeVisible();
  await expect(main.getByTestId("price")).toHaveCount(0);
});

test("AC-05: the hidden address shows the not-found view", async ({ page }) => {
  await page.goto("/ua/products/demo-draft-passport-cover/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Сторінку не знайдено");
  await expect(page.locator("body")).not.toContainText("обкладинка");
});

test("the hidden draft is not linked or mentioned from any built page", () => {
  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
      const full = path.join(dir, d.name);
      return d.isDirectory() ? walk(full) : d.name.endsWith(".html") || d.name.endsWith(".txt") ? [full] : [];
    });
  for (const file of walk(out)) {
    const text = fs.readFileSync(file, "utf8");
    expect(text.includes("demo-draft-passport-cover"), file).toBe(false);
  }
});

test("AC-05 / §6.1: the hidden draft's photo and its optimized variants are not published", async ({ request }) => {
  const images = path.join(out, "images", "products");
  const leaked = fs
    .readdirSync(images, { recursive: true })
    .map(String)
    .filter((f) => f.includes("demo-draft-passport-cover"));
  expect(leaked).toEqual([]);
  expect(fs.existsSync(path.join(out, "images", "next-image-export-optimizer-hashes.json"))).toBe(false);
  const response = await request.get("/images/products/demo-draft-passport-cover-1.jpg");
  expect(response.status()).toBe(404);
  // Photos of visible products are still there.
  expect(fs.existsSync(path.join(images, "demo-bifold-wallet-1.jpg"))).toBe(true);
});

// catalog-browsing AC-08: the product page's category name opens that category's page in the
// same language.
for (const [locale, name] of [
  ["uk", "Гаманці"],
  ["en", "Wallets"],
] as const) {
  test(`AC-08 (${locale}): the category name links to its category page in the same language`, async ({ page }) => {
    await page.goto(`/${SEGMENT[locale]}/products/demo-bifold-wallet/`);
    const link = page.locator("main").getByTestId("category").getByRole("link", { name });
    await expect(link).toHaveAttribute("href", `/${SEGMENT[locale]}/catalog/wallets/`);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`/${SEGMENT[locale]}/catalog/wallets/$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  });
}
