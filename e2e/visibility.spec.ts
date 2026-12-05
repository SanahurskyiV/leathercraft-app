import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { SEGMENT } from "./locales";

// catalog-browsing AC-09 (hidden items leave no trace in the build) and AC-04 (share previews use
// the right photo), against the built out/. Demo: the hidden demo-draft-passport-cover sits in
// wallets; mini-bags holds only the hidden demo-draft-mini-bag and has its own photo.

const out = path.join(process.cwd(), "out");
const readJson = (p: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), p), "utf8"));
const uk = readJson("messages/uk.json");
const en = readJson("messages/en.json");
const miniBags = readJson("content/categories/mini-bags.json") as {
  title: { uk: string; en?: string };
  image: { src: string };
};

function builtFiles(dir = out): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const full = path.join(dir, d.name);
    if (d.isDirectory()) return d.name === "admin" ? [] : builtFiles(full);
    return [full];
  });
}

const rel = (f: string) => path.relative(out, f).split(path.sep).join("/");
const TEXT = /\.(html|txt|json|xml|js|css|webmanifest)$/;

test("AC-09: no built file names or carries a hidden product or the hidden-only category", () => {
  const traces = [
    "demo-draft-passport-cover",
    "demo-draft-mini-bag",
    "mini-bags",
    path.basename(miniBags.image.src, path.extname(miniBags.image.src)),
    miniBags.title.uk,
    ...(miniBags.title.en ? [miniBags.title.en] : []),
  ];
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

test("AC-09: only the published category's photo is in out/images/categories", () => {
  const photos = builtFiles(path.join(out, "images", "categories")).map(rel);
  expect(photos.length).toBeGreaterThan(0);
  for (const p of photos) expect(p).toMatch(/^images\/categories\/(nextImageExportOptimizer\/)?demo-wallets[-.]/);
});

for (const locale of ["uk", "en"] as const) {
  test(`AC-09 (${locale}): the hidden-only category's address is the site's not-found view`, async ({ page }) => {
    const response = await page.goto(`/${SEGMENT[locale]}/catalog/mini-bags/`);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(uk.NotFound.heading);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(en.NotFound.heading);
    const body = await page.locator("body").innerText();
    expect(body).not.toContain(miniBags.title.uk);
  });
}

async function ogImage(page: import("@playwright/test").Page, url: string): Promise<string> {
  await page.goto(url);
  return (await page.locator('meta[property="og:image"]').first().getAttribute("content")) ?? "";
}

test("AC-04: previews use the category photo, the first product's photo, or the brand photo", async ({ page }) => {
  for (const locale of ["uk", "en"] as const) {
    expect(await ogImage(page, `/${SEGMENT[locale]}/catalog/wallets/`)).toMatch(
      /^https?:\/\/[^/]+\/images\/categories\/demo-wallets\.jpg$/,
    );
    expect(await ogImage(page, `/${SEGMENT[locale]}/catalog/card-holders/`)).toMatch(
      /^https?:\/\/[^/]+\/images\/products\/demo-slim-card-holder-1\.jpg$/,
    );
    for (const url of [`/${SEGMENT[locale]}/catalog/`, `/${SEGMENT[locale]}/`]) {
      expect(await ogImage(page, url)).toMatch(/^https?:\/\/[^/]+\/images\/brand\/demo-brand\.jpg$/);
    }
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /— Pundyk Leathercraft$/);
  }
});

test("AC-04: every preview photo exists in the build", async ({ page }) => {
  for (const url of ["/ua/", "/ua/catalog/", "/ua/catalog/wallets/", "/en/catalog/card-holders/"]) {
    const src = new URL(await ogImage(page, url)).pathname;
    expect(fs.existsSync(path.join(out, src)), `${url} → ${src}`).toBe(true);
  }
});

test("no listing renders a number of products", async ({ page }) => {
  for (const url of [
    "/ua/",
    "/en/",
    "/ua/catalog/",
    "/en/catalog/",
    "/ua/catalog/wallets/",
    "/en/catalog/card-holders/",
  ]) {
    await page.goto(url);
    const main = page.locator("main");
    // Prices are the only numbers a listing may show; drop them and look for any other digit.
    const text = (await main.innerText()).replace(/(UAH\s*)?\d[\d\s,.]*(\s*грн)?/g, (m) =>
      /грн|UAH/.test(m) ? "" : m,
    );
    expect(text, url).not.toMatch(/\d/);
  }
});
