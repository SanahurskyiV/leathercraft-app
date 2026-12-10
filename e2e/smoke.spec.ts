import { expect, test } from "@playwright/test";
import { IN_STOCK, productUrl } from "./catalog";
import { SEGMENT } from "./locales";

for (const locale of ["uk", "en"] as const) {
  test(`home page renders in ${locale} with lang and hreflang alternates`, async ({ page }) => {
    const response = await page.goto(`/${SEGMENT[locale]}/`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.locator("h1")).toBeVisible();

    for (const alt of ["uk", "en", "x-default"]) {
      await expect(page.locator(`link[rel="alternate"][hreflang="${alt}"]`)).toHaveCount(1);
    }
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/${SEGMENT[locale]}/$`));
  });
}

// Until the real launch the build is not indexable (NEXT_PUBLIC_SITE_INDEXABLE unset): every page
// asks search engines to stay away, so the catalog never shows up in search results.
test("before launch every page type carries robots noindex, nofollow", async ({ page }) => {
  for (const url of ["/ua/", "/en/", "/ua/catalog/", "/ua/catalog/large/", productUrl("en", IN_STOCK!.slug)]) {
    await page.goto(url);
    await expect(page.locator('meta[name="robots"]'), url).toHaveAttribute("content", "noindex, nofollow");
  }
});

test("unknown URL serves the 404 page", async ({ page }) => {
  const response = await page.goto("/no-such-page/");
  expect(response?.status()).toBe(404);
});
