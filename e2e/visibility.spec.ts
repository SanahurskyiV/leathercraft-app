import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { categories, hiddenProducts, ordered, publishedCategories, visibleProducts } from "./catalog";
import { SEGMENT } from "./locales";

// catalog-browsing AC-09 (hidden items leave no trace in the build) and AC-04 (share previews use
// the right photo), against the built out/ and the owner's catalog in content/ (e2e/catalog.ts).
// The hidden-only and empty category cases are unit-tested over the edge-case catalog fixture
// (src/lib/content/__fixtures__/demo-catalog).

const out = path.join(process.cwd(), "out");

function builtFiles(dir = out): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const full = path.join(dir, d.name);
    if (d.isDirectory()) return d.name === "admin" ? [] : builtFiles(full);
    return [full];
  });
}

const rel = (f: string) => path.relative(out, f).split(path.sep).join("/");
const TEXT = /\.(html|txt|json|xml|js|css|webmanifest)$/;
const stem = (src: string) => path.basename(src, path.extname(src));

test("AC-09: no built file names or carries a hidden product", () => {
  expect(hiddenProducts.length).toBeGreaterThan(0);
  const visibleText = JSON.stringify(visibleProducts);
  const traces = hiddenProducts.flatMap((p) => [
    p.slug,
    ...p.images.map((i) => stem(i.src)),
    // a hidden product's name, unless a visible product happens to use the same words
    ...[p.title?.uk, p.title?.en].filter((t): t is string => !!t && !visibleText.includes(t)),
  ]);
  const files = builtFiles();
  expect(files.length).toBeGreaterThan(20);
  for (const file of files) {
    const name = rel(file);
    for (const trace of traces) expect(name, `file name ${name}`).not.toContain(trace);
    if (TEXT.test(name)) {
      const text = fs.readFileSync(file, "utf8");
      for (const trace of traces) expect(text.includes(trace), `${trace} in ${name}`).toBe(false);
    }
  }
});

test("AC-09: only the published categories' photos are in out/images/categories", () => {
  const own = publishedCategories.flatMap((c) => (c.image ? [stem(c.image.src)] : []));
  const photos = builtFiles(path.join(out, "images", "categories")).map(rel);
  expect(photos.length).toBeGreaterThan(0);
  for (const p of photos) {
    const base = path.posix.basename(p);
    expect(
      own.some((o) => base.startsWith(`${o}-opt-`) || base === `${o}.jpg`),
      p,
    ).toBe(true);
  }
  for (const c of categories.filter((c) => c.image && !publishedCategories.includes(c))) {
    expect(fs.existsSync(path.join(out, c.image!.src)), c.image!.src).toBe(false);
  }
});

async function ogImage(page: import("@playwright/test").Page, url: string): Promise<string> {
  await page.goto(url);
  return (await page.locator('meta[property="og:image"]').first().getAttribute("content")) ?? "";
}

test("AC-04: previews use the category photo, the first product's photo, or the brand photo", async ({ page }) => {
  for (const locale of ["uk", "en"] as const) {
    for (const c of publishedCategories) {
      // its own photo, or the main photo of the first product in its listing
      const first = ordered(visibleProducts.filter((p) => p.category === c.slug))[0];
      const photo = c.image?.src ?? visibleProducts.find((p) => p.slug === first)!.images[0].src;
      expect(new URL(await ogImage(page, `/${SEGMENT[locale]}/catalog/${c.slug}/`)).pathname, c.slug).toBe(photo);
    }
    for (const url of [`/${SEGMENT[locale]}/catalog/`, `/${SEGMENT[locale]}/`]) {
      expect(await ogImage(page, url)).toMatch(/^https?:\/\/[^/]+\/images\/brand\/demo-brand\.jpg$/);
    }
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /— Pundyk Leathercraft$/);
  }
});

test("AC-04: every preview photo exists in the build", async ({ page }) => {
  for (const url of ["/ua/", "/ua/catalog/", "/ua/catalog/large/", "/en/catalog/medium/"]) {
    const src = new URL(await ogImage(page, url)).pathname;
    expect(fs.existsSync(path.join(out, src)), `${url} → ${src}`).toBe(true);
  }
});

test("no listing renders a number of products", async ({ page }) => {
  for (const url of ["/ua/", "/en/", "/ua/catalog/", "/en/catalog/", "/ua/catalog/large/", "/en/catalog/medium/"]) {
    await page.goto(url);
    const main = page.locator("main");
    // Prices are the only numbers a listing may show; drop them and look for any other digit.
    const text = (await main.innerText()).replace(/(UAH\s*)?\d[\d\s,.]*(\s*грн)?/g, (m) =>
      /грн|UAH/.test(m) ? "" : m,
    );
    expect(text, url).not.toMatch(/\d/);
  }
});
