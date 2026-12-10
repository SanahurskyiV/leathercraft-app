import { devices, expect, test } from "@playwright/test";
import { IN_STOCK, MADE_TO_ORDER, productUrl, SOLD_OUT, text } from "./catalog";

// Direct handoff (AC-02, AC-06, AC-07, AC-12; feature ADR-0004): the ready message is always
// visible as text next to the brand's profile name, «Copy message» copies it in one action,
// and «Write in Direct» opens ig.me/m/<handle> on phones (the profile on desktop).

const HANDLE = "pundyk_leathercraft";
const SITE = /https?:\/\/[^/]+/;

test.describe("desktop", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("AC-02 / AC-12: shows the profile and the message, and copies it in one action", async ({ page }) => {
    await page.goto(productUrl("uk", IN_STOCK!.slug));
    const handoff = page.getByTestId("direct-handoff");
    await expect(handoff.getByTestId("profile")).toContainText(`@${HANDLE}`);
    const message = handoff.getByTestId("ready-message");
    await expect(message).toContainText(text(IN_STOCK!.title, "uk"));
    await expect(message).toContainText("купити");
    await expect(message).toContainText(new RegExp(`${SITE.source}${productUrl("uk", IN_STOCK!.slug)}`));

    await handoff.getByRole("button", { name: "Скопіювати повідомлення" }).click();
    await expect(handoff.getByRole("status")).toHaveText("Повідомлення скопійовано");
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    // The OS clipboard may turn LF into CRLF (Windows); the text itself must match exactly.
    expect(clipboard.replace(/\r\n/g, "\n")).toBe(await message.innerText());
  });

  test("on desktop the Direct link goes to the brand profile", async ({ page }) => {
    await page.goto(productUrl("en", IN_STOCK!.slug));
    const link = page.getByTestId("direct-handoff").getByRole("link", { name: "Write in Direct" });
    await expect(link).toHaveAttribute("href", `https://www.instagram.com/${HANDLE}/`);
  });

  test("AC-07: made-to-order message is an order request inviting initials", async ({ page }) => {
    await page.goto(productUrl("uk", MADE_TO_ORDER!.slug));
    const message = page.getByTestId("ready-message");
    await expect(message).toContainText(`замовити «${text(MADE_TO_ORDER!.title, "uk")}»`);
    await expect(message).toContainText("Ініціали для тиснення");
  });

  test("AC-06: sold out — the action asks about a similar item", async ({ page }) => {
    await page.goto(productUrl("uk", SOLD_OUT!.slug));
    const handoff = page.getByTestId("direct-handoff");
    // Review F8: the heading no longer invites buying a sold-out item.
    await expect(handoff.getByRole("heading")).toHaveText("Запитати про схожий виріб у Direct");
    await expect(handoff.getByRole("link", { name: "Запитати про схожий виріб" })).toBeVisible();
    await expect(handoff.getByTestId("ready-message")).toContainText(text(SOLD_OUT!.title, "uk"));
    await expect(handoff.getByTestId("ready-message")).toContainText("схоже");
    await expect(handoff.getByTestId("ready-message")).not.toContainText("Ініціали");
  });

  test("a refused clipboard leaves the message visible and selectable", async ({ browser }) => {
    const context = await browser.newContext({ permissions: [] });
    const page = await context.newPage();
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: () => Promise.reject(new Error("denied")) },
      });
    });
    await page.goto(productUrl("uk", IN_STOCK!.slug));
    const handoff = page.getByTestId("direct-handoff");
    await handoff.getByRole("button", { name: "Скопіювати повідомлення" }).click();
    await expect(handoff.getByRole("status")).toHaveText(/виділіть/i);
    await expect(handoff.getByTestId("ready-message")).toBeVisible();
    await context.close();
  });
});

test.describe("phone", () => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["Pixel 7"];
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });

  test("AC-02: on a phone «Write in Direct» opens the brand's Direct link", async ({ page }) => {
    await page.goto(productUrl("uk", IN_STOCK!.slug));
    const link = page.getByTestId("direct-handoff").getByRole("link", { name: "Написати в Direct" });
    await expect(link).toHaveAttribute("href", `https://ig.me/m/${HANDLE}`);
  });
});

test("without JavaScript the message and profile name are still on the page", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(productUrl("uk", IN_STOCK!.slug));
  await expect(page.getByTestId("ready-message")).toContainText(text(IN_STOCK!.title, "uk"));
  await expect(page.getByTestId("profile")).toContainText(`@${HANDLE}`);
  await context.close();
});
