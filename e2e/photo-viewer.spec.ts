import { devices, expect, test, type Page } from "@playwright/test";
import { GALLERY, productUrl } from "./catalog";

// The product page's photo zoom on the built site: any photo opens it large in a labelled modal
// dialog, ← / → and the buttons step through the photos (wrapping round), Tab stays inside, and
// Esc, the close button or a tap outside the photo close it, giving focus back to the photo.
// A tap on the photo zooms in at that point to look at the leather; the view then follows the
// mouse, a dragging finger or the arrow keys, and loads the largest variant of the photo.

const product = GALLERY!;
const total = product.images.length;

const viewer = (page: Page) => page.getByRole("dialog", { name: "Перегляд фото" });
const position = (page: Page) => page.getByTestId("photo-viewer-position");
const zoomButton = (page: Page) => viewer(page).getByRole("button", { name: "Наблизити фото" });
const photo = (page: Page) => viewer(page).getByRole("img");
const origin = (page: Page) =>
  photo(page).evaluate((img) => img.style.transformOrigin.split(" ").map((v) => Math.round(parseFloat(v))));
const trigger = (page: Page, n: number) => page.getByRole("button", { name: `Збільшити фото ${n} з ${total}` });

test("the catalog has a product with three or more photos", () => {
  expect(GALLERY).toBeDefined();
});

test("no large photo is in the page until the viewer opens", async ({ page }) => {
  await page.goto(productUrl("uk", product.slug));
  await expect(page.getByTestId("photo-viewer")).toBeHidden();
  await expect(page.getByTestId("photo-viewer").locator("img")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Збільшити фото/ })).toHaveCount(total);
});

test("opens on the tapped photo, steps through and closes with Esc", async ({ page }) => {
  await page.goto(productUrl("uk", product.slug));
  await trigger(page, 2).click();

  const dialog = viewer(page);
  await expect(dialog).toBeVisible();
  await expect(position(page)).toHaveText(`2 з ${total}`);
  await expect(dialog.getByRole("button", { name: "Закрити перегляд" })).toBeFocused();
  const photo = dialog.getByRole("img");
  await expect(photo).toHaveAttribute("alt", /.+/);
  await expect
    .poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth))
    .toBeGreaterThan(0);

  await page.keyboard.press("ArrowRight");
  await expect(position(page)).toHaveText(`3 з ${total}`);
  await dialog.getByRole("button", { name: "Попереднє фото" }).click();
  await expect(position(page)).toHaveText(`2 з ${total}`);
  await dialog.getByRole("button", { name: "Наступне фото" }).click();
  await expect(position(page)).toHaveText(`3 з ${total}`);
  await page.keyboard.press("End");
  await expect(position(page)).toHaveText(`${total} з ${total}`);
  await page.keyboard.press("ArrowRight");
  await expect(position(page)).toHaveText(`1 з ${total}`);
  await page.keyboard.press("ArrowLeft");
  await expect(position(page)).toHaveText(`${total} з ${total}`);

  // Tab and Shift+Tab never leave the viewer.
  for (const key of ["Tab", "Tab", "Tab", "Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab"]) {
    await page.keyboard.press(key);
    expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  }

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger(page, 2)).toBeFocused();
});

test("closes with the close button and with a click outside the photo", async ({ page }) => {
  await page.goto(productUrl("uk", product.slug));
  await trigger(page, 1).click();
  await expect(position(page)).toHaveText(`1 з ${total}`);
  await viewer(page).getByRole("button", { name: "Закрити перегляд" }).click();
  await expect(viewer(page)).toBeHidden();

  await trigger(page, 1).click();
  await expect(viewer(page)).toBeVisible();
  const size = page.viewportSize()!;
  await page.mouse.click(size.width / 2, size.height - 4);
  await expect(viewer(page)).toBeHidden();
  await expect(page.locator("html")).not.toHaveAttribute("style", /overflow:\s*hidden/);
});

test("the English page names the viewer in English", async ({ page }) => {
  await page.goto(productUrl("en", product.slug));
  await page.getByRole("button", { name: `Enlarge photo 1 of ${total}` }).click();
  const dialog = page.getByRole("dialog", { name: "Photo viewer" });
  await expect(dialog).toBeVisible();
  await expect(position(page)).toHaveText(`1 of ${total}`);
  await dialog.getByRole("button", { name: "Next photo" }).click();
  await expect(position(page)).toHaveText(`2 of ${total}`);
  await dialog.getByRole("button", { name: "Close the viewer" }).click();
  await expect(dialog).toBeHidden();
});

test("a click on the photo zooms in there, the view follows the mouse and the arrows", async ({ page }) => {
  await page.goto(productUrl("uk", product.slug));
  await trigger(page, 1).click();
  await expect(zoomButton(page)).toHaveAttribute("aria-pressed", "false");
  await expect(viewer(page)).toContainText("Натисніть на фото, щоб роздивитися ближче");

  const box = (await photo(page).boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.75);
  await expect(zoomButton(page)).toHaveAttribute("aria-pressed", "true");
  await expect(photo(page)).toHaveCSS("transform", /^matrix\(2\.5, 0, 0, 2\.5/);
  expect(await origin(page)).toEqual([25, 75]);
  // the closer look loads the largest variant of the photo
  await expect
    .poll(() => photo(page).evaluate((img: HTMLImageElement) => img.complete && img.currentSrc))
    .toMatch(/-opt-1920\./);

  await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.1);
  await expect.poll(() => origin(page)).toEqual([90, 10]);
  // zoomed in, the arrows look round the photo instead of stepping
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => origin(page)).toEqual([80, 10]);
  await expect(position(page)).toHaveText(`1 з ${total}`);

  // Esc zooms out first, then closes
  await page.keyboard.press("Escape");
  await expect(zoomButton(page)).toHaveAttribute("aria-pressed", "false");
  await expect(photo(page)).toHaveCSS("transform", "none");
  await expect(viewer(page)).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(position(page)).toHaveText(`2 з ${total}`);
  await page.keyboard.press("Escape");
  await expect(viewer(page)).toBeHidden();
});

test("the zoom button and + / − zoom in and out at the centre", async ({ page }) => {
  await page.goto(productUrl("uk", product.slug));
  await trigger(page, 1).click();
  await zoomButton(page).click();
  await expect(zoomButton(page)).toHaveAttribute("aria-pressed", "true");
  expect(await origin(page)).toEqual([50, 50]);
  await zoomButton(page).click();
  await expect(zoomButton(page)).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("+");
  await expect(zoomButton(page)).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("-");
  await expect(zoomButton(page)).toHaveAttribute("aria-pressed", "false");
  // stepping to another photo starts it zoomed out
  await zoomButton(page).click();
  await viewer(page).getByRole("button", { name: "Наступне фото" }).click();
  await expect(position(page)).toHaveText(`2 з ${total}`);
  await expect(zoomButton(page)).toHaveAttribute("aria-pressed", "false");
});

test.describe("phone", () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["Pixel 7"];
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });

  test("a swipe steps to the next photo and a tap outside closes", async ({ page }) => {
    await page.goto(productUrl("uk", product.slug));
    await trigger(page, 1).tap();
    const dialog = viewer(page);
    await expect(dialog).toBeVisible();
    const box = (await dialog.boundingBox())!;
    const y = box.height / 2;
    await dialog.dispatchEvent("touchstart", { touches: [{ identifier: 1, clientX: box.width - 40, clientY: y }] });
    await dialog.dispatchEvent("touchend", { changedTouches: [{ identifier: 1, clientX: 40, clientY: y }] });
    await expect(position(page)).toHaveText(`2 з ${total}`);
    await page.touchscreen.tap(box.width / 2, box.height - 4);
    await expect(dialog).toBeHidden();
  });
  test("a tap zooms in, a drag looks round without stepping, another tap zooms out", async ({ page }) => {
    await page.goto(productUrl("uk", product.slug));
    await trigger(page, 1).tap();
    const img = photo(page);
    const box = (await img.boundingBox())!;
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.touchscreen.tap(cx, cy);
    await expect(zoomButton(page)).toHaveAttribute("aria-pressed", "true");
    await expect(viewer(page)).toContainText("Ведіть по фото");

    const [x0, y0] = await origin(page);
    const touch = { pointerType: "touch", pointerId: 7, isPrimary: true, bubbles: true };
    await img.dispatchEvent("pointerdown", { ...touch, clientX: cx, clientY: cy });
    await img.dispatchEvent("pointermove", { ...touch, clientX: cx + 60, clientY: cy + 60 });
    await img.dispatchEvent("pointerup", { ...touch, clientX: cx + 60, clientY: cy + 60 });
    await img.dispatchEvent("click", { clientX: cx + 60, clientY: cy + 60, bubbles: true });
    const [x1, y1] = await origin(page);
    expect(x1).toBeLessThan(x0);
    expect(y1).toBeLessThan(y0);
    // the drag neither stepped to another photo nor zoomed out
    await expect(position(page)).toHaveText(`1 з ${total}`);
    await expect(zoomButton(page)).toHaveAttribute("aria-pressed", "true");

    await page.touchscreen.tap(cx, cy);
    await expect(zoomButton(page)).toHaveAttribute("aria-pressed", "false");
  });
});

// Decided 2026-12-10: a photo opened with the mouse or a finger gets focus back without the focus
// ring, even after the arrow keys stepped through the viewer; opened from the keyboard, it keeps
// the ring, so a keyboard user still sees where they are (WCAG 2.4.7).
const ringed = (page: Page, n: number) => trigger(page, n).evaluate((b) => b.matches(":focus-visible"));

test("a photo opened with the mouse gets focus back without the ring", async ({ page }) => {
  await page.goto(productUrl("uk", product.slug));
  await trigger(page, 3).click();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Escape");
  await expect(viewer(page)).toBeHidden();
  await expect(trigger(page, 3)).toBeFocused();
  expect(await ringed(page, 3)).toBe(false);
});

test("a photo opened from the keyboard keeps the ring when the viewer closes", async ({ page }) => {
  await page.goto(productUrl("uk", product.slug));
  await trigger(page, 3).focus();
  await page.keyboard.press("Enter");
  await expect(viewer(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer(page)).toBeHidden();
  await expect(trigger(page, 3)).toBeFocused();
  expect(await ringed(page, 3)).toBe(true);
});

// Measured before the build (scripts/photo-meta.ts): the main photo carries its real size, and
// each photo's plate its average colour until the photo arrives.
test("the product photos carry their measured size and tint", async ({ page }) => {
  await page.goto(productUrl("uk", product.slug));
  const main = trigger(page, 1).locator("img");
  const [w, h] = await main.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]);
  expect(Number(await main.getAttribute("width")) / Number(await main.getAttribute("height"))).toBeCloseTo(w / h, 1);
  const tint = await trigger(page, 2)
    .locator("img")
    .evaluate((img) => img.style.getPropertyValue("--photo-tint"));
  expect(tint).toMatch(/^#[0-9a-f]{6}$/);
});
