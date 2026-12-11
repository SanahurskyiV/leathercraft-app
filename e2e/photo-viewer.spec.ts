import { devices, expect, test, type Page } from "@playwright/test";
import { GALLERY, productUrl } from "./catalog";

// The product page's photo viewer on the built site: any photo opens it large in a labelled modal
// dialog, ← / → and the buttons step through the photos (wrapping round), Tab stays inside, and
// Esc, the close button or a tap outside the photo close it, giving focus back to the photo.

const product = GALLERY!;
const total = product.images.length;

const viewer = (page: Page) => page.getByRole("dialog", { name: "Перегляд фото" });
const position = (page: Page) => page.getByTestId("photo-viewer-position");
const photo = (page: Page) => viewer(page).getByRole("img");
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

// Decided 2026-12-11: the viewer only shows the photo large; there is no closer zoom inside it.
test("a click on the open photo neither zooms nor steps, and there is no zoom control", async ({ page }) => {
  await page.goto(productUrl("uk", product.slug));
  await trigger(page, 1).click();
  await expect(viewer(page)).toBeVisible();
  // close, previous and next only
  await expect(viewer(page).getByRole("button")).toHaveCount(3);
  await photo(page).click();
  await expect(photo(page)).not.toHaveCSS("transform", /matrix/);
  await expect(position(page)).toHaveText(`1 з ${total}`);
  await expect(viewer(page)).toBeVisible();
  await page.keyboard.press("+");
  await expect(photo(page)).not.toHaveCSS("transform", /matrix/);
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
