import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { SEGMENT } from "./locales";

// The footer's text pages (content/pages/*.json, edited in /admin): reachable from the footer in
// both languages, with their title, the owner's text and the page's SEO tags.

const messages = (locale: "uk" | "en") =>
  JSON.parse(fs.readFileSync(path.join(process.cwd(), `messages/${locale}.json`), "utf8"));
const content = (slug: string) =>
  JSON.parse(fs.readFileSync(path.join(process.cwd(), `content/pages/${slug}.json`), "utf8"));

for (const locale of ["uk", "en"] as const) {
  for (const [slug, key] of [
    ["delivery", "deliveryLink"],
    ["about", "aboutLink"],
  ] as const) {
    test(`the ${slug} page opens from the footer in ${locale}`, async ({ page }) => {
      const t = messages(locale);
      const page_ = content(slug);
      await page.goto(`/${SEGMENT[locale]}/`);
      await page.locator("footer").getByRole("link", { name: t.Site[key] }).click();
      await expect(page).toHaveURL(new RegExp(`/${SEGMENT[locale]}/${slug}/$`));
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("main h1")).toHaveText(page_.title[locale] ?? page_.title.uk);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        new RegExp(`/${SEGMENT[locale]}/${slug}/$`),
      );
      for (const alt of ["uk", "en", "x-default"]) {
        await expect(page.locator(`link[rel="alternate"][hreflang="${alt}"]`)).toHaveCount(1);
      }
    });
  }
}

test("the delivery page shows its sections and the nested payment list", async ({ page }) => {
  await page.goto("/ua/delivery/");
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText([
    "Доставка",
    "Оплата",
    "Терміни виготовлення",
    "Обмін та повернення",
  ]);
  await expect(main.locator("ul ul li")).toHaveCount(2);
  await expect(main.locator("strong").first()).toHaveText("Служба доставки:");
});

test("the English delivery page names international delivery by Nova Post", async ({ page }) => {
  await page.goto("/en/delivery/");
  await expect(page.locator("main")).toContainText("internationally, to the countries where Nova Post operates");
  await expect(page.locator("body")).not.toContainText("no international shipping");
});
