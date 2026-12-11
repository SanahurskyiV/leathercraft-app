import { expect, test } from "@playwright/test";

// The home hero on phones (owner feedback 2026-12-11): the screen shows only the middle of the
// wide photo, between the half-open door on the left (it ends at ~29.5 % of the photo's width)
// and the door edge on the right (it starts at ~62 %). Neither door may show, on a tall or a
// short phone.

const CLEAR = { left: 29.5, right: 62 };

for (const viewport of [
  { width: 360, height: 640 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 412, height: 915 },
]) {
  test(`the hero shows no door at ${viewport.width} × ${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/ua/");
    const img = page.locator("main section img").first();
    await expect(img).toBeVisible();
    // The part of the photo inside the screen, in percent of the photo's drawn width: the box may
    // be wider than the screen and the photo (object-cover) wider than its box, cropped by the
    // horizontal object-position.
    const [left, right] = await img.evaluate((el: HTMLImageElement) => {
      const box = el.getBoundingClientRect();
      const ratio = el.naturalWidth / el.naturalHeight;
      const drawnWidth = Math.max(box.width, box.height * ratio);
      const x = parseFloat(getComputedStyle(el).objectPosition.split(" ")[0]) / 100;
      const x0 = -box.left + (drawnWidth - box.width) * x;
      return [(x0 / drawnWidth) * 100, ((x0 + window.innerWidth) / drawnWidth) * 100];
    });
    expect(left, "left edge of the screen in the photo").toBeGreaterThanOrEqual(CLEAR.left);
    expect(right, "right edge of the screen in the photo").toBeLessThanOrEqual(CLEAR.right);
  });
}
