import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import {
  categories,
  type ContentProduct,
  HIDDEN,
  hiddenProducts,
  IN_STOCK,
  MADE_TO_ORDER,
  priceText,
  productUrl,
  SOLD_OUT,
  text,
  visibleProducts,
} from "./catalog";
import { SEGMENT } from "./locales";

// Product page states (spec §5 AC-01, AC-05, AC-06, AC-07, AC-13) against the built out/, on
// whichever products of the owner's catalog have each state (e2e/catalog.ts).

const out = path.join(process.cwd(), "out");
const uk = JSON.parse(fs.readFileSync(path.join(process.cwd(), "messages/uk.json"), "utf8"));
const en = JSON.parse(fs.readFileSync(path.join(process.cwd(), "messages/en.json"), "utf8"));
const inStock = IN_STOCK!;
const madeToOrder = MADE_TO_ORDER!;
const soldOut = SOLD_OUT!;
const hidden = HIDDEN!;

test("the catalog has a product for every state the page shows, and a hidden draft", () => {
  for (const [name, p] of Object.entries({ IN_STOCK, MADE_TO_ORDER, SOLD_OUT, HIDDEN })) expect(p, name).toBeDefined();
});

test("a page is built for every visible product in both locales, none for the hidden draft", () => {
  for (const locale of ["uk", "en"] as const) {
    for (const { slug } of visibleProducts) {
      expect(fs.existsSync(path.join(out, SEGMENT[locale], "products", slug, "index.html")), `${locale}/${slug}`).toBe(
        true,
      );
    }
    for (const { slug } of hiddenProducts) {
      expect(fs.existsSync(path.join(out, SEGMENT[locale], "products", slug))).toBe(false);
    }
  }
});

test("AC-01: in-stock product shows name, photos, price, label, details, gift wrapping", async ({ page }) => {
  await page.goto(productUrl("uk", inStock.slug));
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(text(inStock.title, "uk"));
  await expect(main.getByRole("region", { name: uk.ProductPage.photos }).locator("img[alt]")).toHaveCount(
    inStock.images.length,
  );
  await expect(main.getByTestId("price")).toHaveText(priceText(inStock.price!, "uk"));
  await expect(main.getByTestId("price")).toContainText("грн");
  await expect(main.getByTestId("availability")).toHaveText(uk.ProductPage.availability.in_stock);
  await expect(main).toContainText(text(inStock.description, "uk"));
  await expect(main.getByTestId("detail-materials")).toContainText(text(inStock.materials, "uk"));
  for (const c of inStock.colors ?? []) await expect(main.getByTestId("detail-colors")).toContainText(c.uk);
  await expect(main.getByTestId("gift-wrapping")).toContainText("подарункове пакування");
  const category = categories.find((c) => c.slug === inStock.category)!;
  await expect(main.getByTestId("category")).toContainText(text(category.title, "uk"));
  // Owner, 2026-12-14: name, then label and price, then the «Опис» accordion, then «Характеристики».
  const priceBox = await main.getByTestId("price").boundingBox();
  const descriptionBox = await main.getByTestId("description").boundingBox();
  const detailsBox = await main.locator("summary", { hasText: uk.ProductPage.sections.details }).boundingBox();
  expect(descriptionBox!.y).toBeGreaterThan(priceBox!.y);
  expect(detailsBox!.y).toBeGreaterThan(descriptionBox!.y);
});

test("AC-01 (en): English interface and English fields", async ({ page }) => {
  await page.goto(productUrl("en", inStock.slug));
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(text(inStock.title, "en"));
  await expect(main.getByTestId("availability")).toHaveText(en.ProductPage.availability.in_stock);
  await expect(main.getByTestId("price")).toContainText(priceText(inStock.price!, "en"));
  for (const c of inStock.colors ?? []) await expect(main.getByTestId("detail-colors")).toContainText(text(c, "en"));
  await expect(main.getByTestId("delivery")).toContainText(/Ukraine/);
  // Owner, 2026-12-14: gift wrapping, then delivery, stand below the Direct block.
  const directBox = await main.getByTestId("direct-handoff").boundingBox();
  const giftBox = await main.getByTestId("gift-wrapping").boundingBox();
  const deliveryBox = await main.getByTestId("delivery").boundingBox();
  expect(giftBox!.y).toBeGreaterThan(directBox!.y + directBox!.height - 1);
  expect(deliveryBox!.y).toBeGreaterThan(giftBox!.y);
});

test("AC-07: made-to-order product shows the label, with no lead time and no embossing note", async ({ page }) => {
  await page.goto(productUrl("uk", madeToOrder.slug));
  const main = page.locator("main");
  await expect(main.getByTestId("availability")).toHaveText(uk.ProductPage.availability.made_to_order);
  // Owner, 2026-12-14: no «ready in about N days» any more.
  await expect(main).not.toContainText("Буде готово");
  await expect(main).not.toContainText("тиснення імені");
  await expect(main.getByTestId("price")).toBeVisible();

  await page.goto(productUrl("en", madeToOrder.slug));
  await expect(page.locator("main")).not.toContainText(/ready in about/i);
});

test("AC-06: sold-out product keeps photos and description, drops price and notes", async ({ page }) => {
  await page.goto(productUrl("uk", soldOut.slug));
  const main = page.locator("main");
  await expect(main.getByTestId("availability")).toHaveText(uk.ProductPage.availability.sold_out);
  await expect(main.getByRole("region", { name: uk.ProductPage.photos }).locator("img[alt]")).toHaveCount(
    soldOut.images.length,
  );
  for (const id of ["price", "gift-wrapping"]) {
    await expect(main.getByTestId(id), id).toHaveCount(0);
  }
  await expect(main).not.toContainText(priceText(soldOut.price!, "uk"));
});

test("AC-13: no row, label or placeholder for empty details", async ({ page }) => {
  await page.goto(productUrl("uk", madeToOrder.slug));
  const main = page.locator("main");
  // Every bag has materials and colours now (2026-12-14); its empty dimensions leave no row.
  await expect(main.getByTestId("detail-dimensions")).toHaveCount(0);
  await expect(main).not.toContainText("Розміри");
});

test("AC-05: a hidden product's address is the site's not-found page with no trace of it", async ({ page }) => {
  for (const locale of ["uk", "en"] as const) {
    const response = await page.goto(productUrl(locale, hidden.slug));
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(uk.NotFound.heading);
    const body = page.locator("body");
    await expect(body).not.toContainText(text(hidden.title, "uk"));
    if (hidden.title?.en) await expect(body).not.toContainText(hidden.title.en);
    expect(await page.content()).not.toContain(hidden.slug);
  }
});

for (const locale of ["uk", "en"] as const) {
  test(`every gallery photo has a non-empty alt and every page has the handoff (${locale})`, async ({ page }) => {
    for (const { slug } of visibleProducts) {
      await page.goto(productUrl(locale, slug));
      const imgs = page.locator("main img");
      const count = await imgs.count();
      expect(count, slug).toBeGreaterThan(0);
      for (let i = 0; i < count; i++) {
        expect((await imgs.nth(i).getAttribute("alt"))?.trim(), `${slug} img ${i}`).toBeTruthy();
      }
      await expect(page.getByTestId("direct-handoff"), slug).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
    }
  });
}

test("AC-07 (en): English interface on a made-to-order page", async ({ page }) => {
  await page.goto(productUrl("en", madeToOrder.slug));
  const main = page.locator("main");
  await expect(main.getByTestId("availability")).toHaveText(en.ProductPage.availability.made_to_order);
  await expect(main.getByTestId("ready-message")).toContainText(`order “${text(madeToOrder.title, "en")}”`);
  await expect(main.getByTestId("ready-message")).not.toContainText(/embossing/i);
  await expect(main.getByRole("button", { name: "Copy message" })).toBeVisible();
});

test("AC-06 (en): sold-out action asks about a similar item", async ({ page }) => {
  await page.goto(productUrl("en", soldOut.slug));
  const main = page.locator("main");
  await expect(main.getByTestId("availability")).toHaveText(en.ProductPage.availability.sold_out);
  await expect(main.getByRole("link", { name: "Ask about a similar item" })).toBeVisible();
  await expect(main.getByTestId("price")).toHaveCount(0);
});

test("the hidden draft is not linked or mentioned from any built page", () => {
  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
      const full = path.join(dir, d.name);
      return d.isDirectory() ? walk(full) : d.name.endsWith(".html") || d.name.endsWith(".txt") ? [full] : [];
    });
  for (const file of walk(out)) {
    const text = fs.readFileSync(file, "utf8");
    for (const { slug } of hiddenProducts) expect(text.includes(slug), `${slug} in ${file}`).toBe(false);
  }
});

test("AC-05 / §6.1: the hidden draft's photo and its optimized variants are not published", async ({ request }) => {
  const images = path.join(out, "images", "products");
  const published = fs.readdirSync(images, { recursive: true }).map(String);
  for (const { slug } of hiddenProducts) expect(published.filter((f) => f.includes(slug))).toEqual([]);
  expect(fs.existsSync(path.join(out, "images", "next-image-export-optimizer-hashes.json"))).toBe(false);
  const response = await request.get(hidden.images[0].src);
  expect(response.status()).toBe(404);
  // Photos of visible products are still there.
  expect(fs.existsSync(path.join(out, inStock.images[0].src))).toBe(true);
});

// catalog-browsing AC-08: the product page's category name opens that category's page in the
// same language.
for (const locale of ["uk", "en"] as const) {
  test(`AC-08 (${locale}): the category name links to its category page in the same language`, async ({ page }) => {
    const category = categories.find((c) => c.slug === inStock.category)!;
    const name = text(category.title, locale);
    await page.goto(productUrl(locale, inStock.slug));
    const link = page.locator("main").getByTestId("category").getByRole("link", { name });
    await expect(link).toHaveAttribute("href", `/${SEGMENT[locale]}/catalog/${category.slug}/`);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`/${SEGMENT[locale]}/catalog/${category.slug}/$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  });
}

// The photos after the main one share one 4:5 frame, so the gallery grid stays even whatever the
// shape of each photo (owner, 2026-12-10).
test("the other photos of a product are all the same size", async ({ page }) => {
  const product = visibleProducts.find((p) => p.images.length >= 4)!;
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(productUrl("uk", product.slug));
  const photos = page
    .getByRole("region", { name: uk.ProductPage.photos })
    .locator("img")
    .filter({ hasNot: page.locator("xpath=self::*[@fetchpriority]") });
  await expect(photos).toHaveCount(product.images.length - 1);
  const boxes = await photos.evaluateAll((imgs) => imgs.map((i) => i.getBoundingClientRect()));
  for (const b of boxes) {
    expect(Math.round(b.width)).toBe(Math.round(boxes[0].width));
    expect(Math.round(b.height)).toBe(Math.round(boxes[0].height));
    expect(b.height / b.width).toBeCloseTo(5 / 4, 1);
  }
});

// Owner, 2026-12-13: every bag can be made in another colour, and «You may also like» shows the
// same model in its other colours, then the rest of its category (the selection is unit-tested in
// listing.test.ts): one row of catalog cards, never the product itself.
for (const locale of ["uk", "en"] as const) {
  const t = locale === "uk" ? uk : en;
  test(`(${locale}) the page offers other colours and related bags of its category`, async ({ page }) => {
    await page.goto(productUrl(locale, inStock.slug));
    await expect(page.getByTestId("other-colors")).toHaveText(t.ProductPage.otherColors);
    const related = page.getByRole("region", { name: t.ProductPage.related });
    const model = (p: ContentProduct) => p.model?.trim().toLowerCase() || undefined;
    const candidates = visibleProducts.filter(
      (p) =>
        p.slug !== inStock.slug &&
        (p.category === inStock.category || (model(inStock) !== undefined && model(p) === model(inStock))),
    );
    // It comes once the page has loaded (AfterLoad), so wait for the cards.
    await expect(related.locator("li a")).toHaveCount(Math.min(4, candidates.length));
    const links = await related.locator("li a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    expect(links).not.toContain(productUrl(locale, inStock.slug));
  });
}

// The related bags scroll sideways (owner, 2026-12-13): one row of cards on a phone, wider than the
// screen once there are three or more, so the visitor swipes rather than scrolls down.
test("the related bags stand in one row that scrolls sideways on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(productUrl("uk", inStock.slug));
  const list = page.getByRole("region", { name: uk.ProductPage.related }).locator("ul");
  await expect(list.locator("li").first()).toBeVisible();
  const tops = await list.locator("li").evaluateAll((lis) => lis.map((li) => li.getBoundingClientRect().top));
  expect(new Set(tops).size).toBe(1);
  if (tops.length >= 3) {
    const overflow = await list.evaluate((ul) => ul.scrollWidth > ul.clientWidth);
    expect(overflow).toBe(true);
  }
});

// A detail's small-caps label and its value share one text baseline (owner's screenshot,
// 2026-12-13: the labels sat about 3 px higher than the values).
test("the details' labels and values stand on one baseline", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(productUrl("uk", inStock.slug));
  await page.locator("main summary", { hasText: uk.ProductPage.sections.details }).click();
  const rows = await page.locator("main dl > div").evaluateAll((divs) =>
    divs.map((div) =>
      [...div.children].map((cell) => {
        // An empty inline-block sits on its line's baseline.
        const probe = document.createElement("span");
        probe.style.display = "inline-block";
        cell.append(probe);
        const y = probe.getBoundingClientRect().bottom;
        probe.remove();
        return y;
      }),
    ),
  );
  expect(rows.length).toBeGreaterThan(0);
  for (const [label, value] of rows) expect(Math.abs(label! - value!)).toBeLessThanOrEqual(0.5);
});

// Owner, 2026-12-14: «Опис» and «Характеристики» are accordions, «Опис» open and
// «Характеристики» closed, that toggle on a tap; on desktop their content is always shown and there is no accordion row.
test("phone: description open, details closed, both toggle on a tap", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(productUrl("uk", inStock.slug));
  const main = page.locator("main");
  const summaries = main.locator("summary");
  await expect(summaries).toHaveText([uk.ProductPage.sections.description, uk.ProductPage.sections.details]);
  await expect(main.getByTestId("description")).toBeVisible();
  await expect(main.getByTestId("detail-materials").locator("dd")).toBeHidden();
  await summaries.nth(1).click();
  await expect(main.getByTestId("detail-materials").locator("dd")).toBeVisible();
  await summaries.first().click();
  await expect(main.getByTestId("description")).toBeHidden();
});

test("desktop: the same accordions, description open and details closed", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(productUrl("en", inStock.slug));
  const main = page.locator("main");
  const summaries = main.locator("summary");
  await expect(summaries).toHaveText([en.ProductPage.sections.description, en.ProductPage.sections.details]);
  await expect(main.getByTestId("description")).toBeVisible();
  await expect(main.getByTestId("detail-materials").locator("dd")).toBeHidden();
  await summaries.nth(1).click();
  await expect(main.getByTestId("detail-materials").locator("dd")).toBeVisible();
  // No linen panel any more: the description sits on the page background.
  const panel = await main.getByTestId("description").evaluate((p) => getComputedStyle(p).backgroundColor);
  expect(panel).toBe("rgba(0, 0, 0, 0)");
});

// Owner, 2026-12-14: fewer text styles. The notes around the Direct block share one size and
// colour; inside the accordions the description, the detail labels and their values share one size.
test("the notes share one style, the accordion content one size", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(productUrl("uk", inStock.slug));
  const main = page.locator("main");
  const style = (id: string) =>
    main.getByTestId(id).evaluate((el) => {
      const s = getComputedStyle(el);
      return `${s.fontSize} ${s.fontWeight} ${s.color}`;
    });
  const note = await style("other-colors");
  expect(await style("gift-wrapping")).toBe(note);
  expect(await style("delivery")).toBe(note);

  const size = (el: Element) => getComputedStyle(el).fontSize;
  const description = await main.getByTestId("description").evaluate(size);
  expect(await main.getByTestId("detail-materials").locator("dt").evaluate(size)).toBe(description);
  expect(await main.getByTestId("detail-materials").locator("dd").evaluate(size)).toBe(description);
});
