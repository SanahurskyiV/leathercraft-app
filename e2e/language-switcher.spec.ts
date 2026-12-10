import { expect, test } from "@playwright/test";
import { IN_STOCK, productUrl } from "./catalog";

// The header's UA / EN switch (roadmap step 5) and the /ua/ address of Ukrainian pages
// (ADR-0004 amendment 2026-12-05), against the built out/.

const PAIRS = [
  ["/ua/", "/en/"],
  ["/ua/catalog/", "/en/catalog/"],
  ["/ua/catalog/large/", "/en/catalog/large/"],
  [productUrl("uk", IN_STOCK!.slug), productUrl("en", IN_STOCK!.slug)],
] as const;

for (const [ua, en] of PAIRS) {
  test(`the switch moves between ${ua} and ${en} and keeps the page`, async ({ page }) => {
    await page.goto(ua);
    await expect(page.locator("html")).toHaveAttribute("lang", "uk");
    const nav = page.getByRole("navigation", { name: "Мова сайту" });
    await expect(nav.locator('[aria-current="true"]')).toHaveText("UA");
    await nav.getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL(new RegExp(`${en}$`));
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    const back = page.getByRole("navigation", { name: "Site language" });
    await expect(back.locator('[aria-current="true"]')).toHaveText("EN");
    await back.getByRole("link", { name: "Українська" }).click();
    await expect(page).toHaveURL(new RegExp(`${ua}$`));
    await expect(page.locator("html")).toHaveAttribute("lang", "uk");
  });
}

test("Ukrainian pages say lang and hreflang uk while their address says /ua/", async ({ page }) => {
  await page.goto("/ua/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/ua\/$/);
  await expect(page.locator('link[rel="alternate"][hreflang="uk"]')).toHaveAttribute("href", /\/ua\/$/);
  await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute("href", /\/ua\/$/);
});

test("no page is built under the old /uk/ address", async ({ request }) => {
  expect((await request.get("/uk/")).status()).toBe(404);
});

test("the switch fits the header on one line at 375 px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(productUrl("uk", IN_STOCK!.slug));
  const header = await page.locator("header").boundingBox();
  const sw = await page.getByRole("navigation", { name: "Мова сайту" }).boundingBox();
  expect(header!.height).toBe(64);
  expect(sw!.x + sw!.width).toBeLessThanOrEqual(375);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
