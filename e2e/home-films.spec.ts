import { expect, test } from "@playwright/test";

// The home page films (ADR-0005): no video is fetched while the visitor is on the first screen;
// scrolled near, each film loads, plays muted and loops over its poster.

const FILMS = "[data-testid=home-films]";

for (const viewport of [
  { width: 375, height: 667 },
  { width: 1280, height: 800 },
]) {
  test(`films load only near the viewport and then loop (${viewport.width} px)`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const videos: string[] = [];
    page.on("request", (r) => {
      if (r.url().endsWith(".mp4")) videos.push(r.url());
    });

    await page.goto("/ua/");
    await page.waitForLoadState("networkidle");
    expect(videos, "no film on the first screen").toEqual([]);

    await page.locator(FILMS).scrollIntoViewIfNeeded();
    const films = page.locator(`${FILMS} video`);
    await expect(films).toHaveCount(4);
    await expect
      .poll(() =>
        films.evaluateAll((vs: HTMLVideoElement[]) => vs.filter((v) => !v.paused && v.muted && v.loop).length),
      )
      .toBeGreaterThan(0);
    expect(videos.length).toBeGreaterThan(0);
  });
}
