import { expect, test } from "@playwright/test";

for (const locale of ["uk", "en"] as const) {
  test(`home page renders in ${locale} with lang and hreflang alternates`, async ({ page }) => {
    const response = await page.goto(`/${locale}/`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.locator("h1")).toBeVisible();

    for (const alt of ["uk", "en", "x-default"]) {
      await expect(page.locator(`link[rel="alternate"][hreflang="${alt}"]`)).toHaveCount(1);
    }
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/${locale}/$`));
  });
}

test("unknown URL serves the 404 page", async ({ page }) => {
  const response = await page.goto("/no-such-page/");
  expect(response?.status()).toBe(404);
});
