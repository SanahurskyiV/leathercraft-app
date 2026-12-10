import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { LANDSCAPE, LONGEST_NAME, PORTRAIT, productUrl } from "./catalog";

// The first screen of a product page (visual-identity spec AC-01, AC-02, AC-04, AC-07; §6 phone
// layout + CLS rows; sad §10 QG-2), against the built out/, at a phone and a desktop size.
// The products come from the owner's catalog (e2e/catalog.ts): the one with the longest name (it
// has ї, є, ґ and an apostrophe), one with a landscape main photo and one with a portrait one.

const SIZES = [
  { width: 375, height: 667 },
  { width: 1280, height: 800 },
];
const LONG = productUrl("uk", LONGEST_NAME.slug);
const PRODUCTS = [
  LONG,
  productUrl("uk", LANDSCAPE!.slug),
  productUrl("uk", PORTRAIT!.slug),
  productUrl("en", LONGEST_NAME.slug),
];
const uk = JSON.parse(fs.readFileSync(path.join(process.cwd(), "messages/uk.json"), "utf8"));
const HEADER_HEIGHT = 64;
const FONTS = "**/_next/static/media/*.woff2";

/** Wait two animation frames, so layout-shift entries from the last change are recorded. */
async function nextFrames(page: Page) {
  await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
}

/** Sum of layout-shift entries without recent input (the CLS of a short visit). */
async function trackLayoutShift(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { __cls: number }).__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
        if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
}
const cls = (page: Page) => page.evaluate(() => (window as unknown as { __cls: number }).__cls);

/** Families whose face finished loading, by exact name: "pundykDisplay Fallback" is a
 * local() face that reports "loaded" too, so a substring match would pass with no brand font. */
const loadedFamilies = (page: Page) =>
  page.evaluate(() =>
    [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/["']/g, "").toLowerCase()),
  );
const BRAND_FACES = ["pundykdisplay", "inter"];

async function mainPhotoLoaded(page: Page) {
  const img = page.locator("main img").first();
  await expect(img).toBeVisible();
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  return img;
}

async function expectInsideViewport(page: Page, selector: string, height: number) {
  const box = await page.locator(selector).first().boundingBox();
  expect(box, selector).not.toBeNull();
  expect(box!.y, `${selector} top`).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height, `${selector} bottom`).toBeLessThanOrEqual(height);
}

async function expectOneLineHeaderAndNoSideScroll(page: Page) {
  const header = (await page.locator("header").boundingBox())!;
  expect(header.height).toBe(HEADER_HEIGHT);
  for (const part of ["[data-brand-logo]", "header a >> nth=1"]) {
    const box = (await page.locator(part).first().boundingBox())!;
    expect(box.y, part).toBeGreaterThanOrEqual(header.y);
    expect(box.y + box.height, part).toBeLessThanOrEqual(header.y + header.height);
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

for (const size of SIZES) {
  test.describe(`${size.width}×${size.height}`, () => {
    test.use({ viewport: size });

    for (const url of PRODUCTS) {
      test(`AC-02: logo, whole main photo, name and price above the fold on ${url}`, async ({ page }) => {
        await page.goto(url);
        await mainPhotoLoaded(page);
        await expectInsideViewport(page, "header [data-brand-logo]", size.height);
        await expectInsideViewport(page, "main img", size.height);
        await expectInsideViewport(page, "main h1", size.height);
        await expectInsideViewport(page, '[data-testid="price"]', size.height);
        await expectOneLineHeaderAndNoSideScroll(page);
      });
    }

    test("AC-01: white header and page, oxblood heading and price in the brand typefaces", async ({ page }) => {
      await page.goto(productUrl("uk", LANDSCAPE!.slug));
      await page.evaluate(() => document.fonts.ready);
      const style = (sel: string, prop: string) =>
        page
          .locator(sel)
          .first()
          .evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);
      // the white page colour at 95 % behind a blur; Chromium reports it in oklab
      expect(await style("header", "background-color")).toMatch(/^oklab\(0\.9999\d* [\d.e-]+ [\d.e-]+ \/ 0\.95\)$/);
      expect(await style("header", "color")).toBe("rgb(42, 31, 24)");
      expect(await style("body", "background-color")).toBe("rgb(255, 255, 255)");
      expect(await style("main h1", "color")).toBe("rgb(107, 30, 26)");
      expect(await style('[data-testid="price"]', "color")).toBe("rgb(107, 30, 26)");
      expect(await style("main h1", "font-family")).toMatch(/^["']?pundykDisplay/i);
      expect(await style("main p", "font-family")).toMatch(/^["']?inter/i);
      expect(await style("body", "font-variant-numeric")).toBe("lining-nums");
      expect(await loadedFamilies(page)).toEqual(expect.arrayContaining(BRAND_FACES));
    });

    test("AC-04: with the fonts delayed text shows at once, the header keeps its height, CLS ≤ 0.1", async ({
      page,
    }) => {
      await trackLayoutShift(page);
      let release!: () => void;
      const held = new Promise<void>((r) => (release = r));
      await page.route(FONTS, async (route) => {
        await held;
        await route.continue();
      });
      await page.goto(LONG, { waitUntil: "domcontentloaded" });
      await expect(page.locator("main h1")).toBeVisible();
      await expect(page.locator("header a").first()).toHaveAccessibleName(uk.Site.brandName);
      expect((await page.locator("header").boundingBox())!.height).toBe(HEADER_HEIGHT);
      release();
      await page.evaluate(() => document.fonts.ready);
      // the brand typefaces did replace the fallback, so the CLS below includes the swap
      expect(await loadedFamilies(page)).toEqual(expect.arrayContaining(BRAND_FACES));
      await mainPhotoLoaded(page);
      await nextFrames(page);
      await expectOneLineHeaderAndNoSideScroll(page);
      expect(await cls(page)).toBeLessThanOrEqual(0.1);
    });

    test("AC-04: with the fonts blocked the fallback stays readable and CLS ≤ 0.1", async ({ page }) => {
      await trackLayoutShift(page);
      await page.route(FONTS, (route) => route.abort());
      await page.goto(LONG);
      await mainPhotoLoaded(page);
      await expect(page.locator("main h1")).toBeVisible();
      await expect(page.locator('[data-testid="price"]')).toBeVisible();
      await expectOneLineHeaderAndNoSideScroll(page);
      expect(await cls(page)).toBeLessThanOrEqual(0.1);
    });

    test("AC-07: a long name with ї, є, ґ and an apostrophe wraps inside the column", async ({ page }) => {
      await page.goto(LONG);
      await page.evaluate(() => document.fonts.ready);
      const h1 = page.locator("main h1");
      await expect(h1).toContainText(/ї.*є|є.*ї/);
      await expect(h1).toContainText("ґ");
      await expect(h1).toContainText("’");
      const fit = await h1.evaluate((el) => {
        const line = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.2;
        return { lines: el.getBoundingClientRect().height / line, overflow: el.scrollWidth - el.clientWidth };
      });
      expect(fit.lines).toBeGreaterThan(1.5);
      expect(fit.overflow).toBeLessThanOrEqual(0);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  });
}

// The rest of the Latin-1 Supplement lives in on-demand files (src/app/fonts.ts; review
// 2026-12-05-2 N1): a page without such a character never downloads them, and one that gets
// an é, ü or ® loads them and renders that character in the brand faces.
test("AC-07: the Latin-1 font files load only for a page that uses é, ü or ®", async ({ page }) => {
  const fonts: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".woff2")) fonts.push(r.url());
  });
  await page.goto(productUrl("en", LONGEST_NAME.slug));
  await page.evaluate(() => document.fonts.ready);
  await mainPhotoLoaded(page);
  expect(fonts.filter((u) => /playfair|inter/.test(u))).toHaveLength(2);
  expect(fonts.filter((u) => /latin1/.test(u))).toEqual([]);

  await page.locator("main h1").evaluate((el) => el.append(" Café ®"));
  await page
    .locator("main p")
    .first()
    .evaluate((el) => el.append(" Müller ½"));
  await expect.poll(() => loadedFamilies(page)).toEqual(expect.arrayContaining(["pundykdisplaylatin1", "interlatin1"]));
  expect(fonts.filter((u) => /latin1/.test(u))).toHaveLength(2);
});
