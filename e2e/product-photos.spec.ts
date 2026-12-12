import { expect, test, type Page } from "@playwright/test";
import { GALLERY, productUrl } from "./catalog";

// The product photos (owner, 2026-12-12): on phones they are one strip that scrolls sideways, each
// photo snapping into place and the next one peeking in at the right edge, as in the reference
// shop. From md they stay where they were: the main photo in the left column, the rest in a grid
// below it, nothing to scroll sideways.

const product = GALLERY!;
const strip = (page: Page) => page.getByRole("region", { name: "Фото товару" });

for (const viewport of [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 412, height: 915 },
]) {
  test(`phone ${viewport.width} × ${viewport.height}: the photos scroll sideways and the next one peeks in`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto(productUrl("uk", product.slug));
    const photos = strip(page).getByRole("img");
    await expect(photos).toHaveCount(product.images.length);
    const box = (await strip(page).boundingBox())!;
    expect(await strip(page).evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    expect(await strip(page).evaluate((el) => getComputedStyle(el).scrollSnapType)).toMatch(/^x mandatory/);

    // the first photo is whole, the second starts inside the screen and is cut by its right edge
    const first = (await photos.nth(0).boundingBox())!;
    const second = (await photos.nth(1).boundingBox())!;
    expect(first.x).toBeGreaterThanOrEqual(0);
    expect(first.x + first.width).toBeLessThanOrEqual(viewport.width);
    expect(second.x).toBeLessThan(viewport.width - 24);
    expect(second.x + second.width).toBeGreaterThan(viewport.width);
    // the strip runs to the right edge of the screen, so the peek is not cut by the page margin
    expect(box.x + box.width).toBe(viewport.width);

    // scrolled to the end, the last photo is whole on the screen, and the page itself never scrolls sideways
    await strip(page).evaluate((el) => el.scrollTo({ left: el.scrollWidth }));
    const last = photos.nth(product.images.length - 1);
    await expect
      .poll(async () => (await last.boundingBox())!.x + (await last.boundingBox())!.width)
      .toBeLessThanOrEqual(viewport.width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
      0,
    );
  });
}

test("desktop: the main photo fills the column and the others sit in a grid below, nothing scrolls sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(productUrl("uk", product.slug));
  expect(await strip(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  const photos = strip(page).getByRole("img");
  const main = (await photos.nth(0).boundingBox())!;
  const second = (await photos.nth(1).boundingBox())!;
  const third = (await photos.nth(2).boundingBox())!;
  expect(second.y).toBeGreaterThan(main.y + main.height - 1);
  expect(third.y).toBe(second.y);
  expect(second.width + third.width).toBeLessThanOrEqual(main.width);
});
