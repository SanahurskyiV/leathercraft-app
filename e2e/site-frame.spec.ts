import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { HIDDEN, IN_STOCK, MADE_TO_ORDER, productUrl } from "./catalog";

// The shared site frame on every built page (visual-identity spec AC-03, AC-05, AC-07, AC-08;
// ADR-0004), against the built out/.

const out = path.join(process.cwd(), "out");
const readJson = (p: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), p), "utf8"));
const uk = readJson("messages/uk.json");
const en = readJson("messages/en.json");
const site = readJson("content/site.json") as {
  instagramHandle: string;
  threadsHandle?: string;
  tiktokHandle?: string;
};
const HANDLE = site.instagramHandle;
const PROFILE = `https://www.instagram.com/${HANDLE}/`;
const DIRECT = `https://ig.me/m/${HANDLE}`;
// The footer's other social profiles (Threads, TikTok), in its order, when the settings name them.
const OTHER_SOCIALS = [
  ...(site.threadsHandle ? [`https://www.threads.com/@${site.threadsHandle}`] : []),
  ...(site.tiktokHandle ? [`https://www.tiktok.com/@${site.tiktokHandle}`] : []),
];

function sitePages(dir = out): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const full = path.join(dir, d.name);
    if (d.isDirectory()) return d.name === "_next" || d.name === "admin" ? [] : sitePages(full);
    return d.name.endsWith(".html") ? [full] : [];
  });
}

/** The file serving an internal URL path, or undefined. */
function builtFile(href: string): string | undefined {
  const clean = href.split(/[?#]/)[0];
  const candidates = clean.endsWith("/") ? [`${clean}index.html`] : [clean, `${clean}.html`, `${clean}/index.html`];
  return candidates.map((c) => path.join(out, c)).find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
}

const PAGES = [
  "/ua/",
  "/en/",
  "/ua/catalog/",
  "/en/catalog/",
  productUrl("uk", IN_STOCK!.slug),
  productUrl("en", IN_STOCK!.slug),
  "/404.html",
];

test("every built page has exactly one header with the logo and one footer", () => {
  const pages = sitePages();
  expect(pages.length).toBeGreaterThanOrEqual(10);
  for (const file of pages) {
    const html = fs.readFileSync(file, "utf8");
    const rel = path.relative(out, file);
    expect(html.match(/<header\b/g), `${rel} header`).toHaveLength(1);
    expect(html.match(/<footer\b/g), `${rel} footer`).toHaveLength(1);
    expect(html, `${rel} logo`).toContain("data-brand-logo");
  }
});

test("no built page carries a misspelt or second Instagram handle", () => {
  for (const file of sitePages()) {
    const html = fs.readFileSync(file, "utf8");
    const handles = new Set([...html.matchAll(/(?:instagram\.com|ig\.me\/m)\/([\w.]+)/g)].map((m) => m[1]));
    expect([...handles], path.relative(out, file)).toEqual([HANDLE]);
    expect(html).not.toMatch(/pundykleathercraft/i);
  }
});

async function frameLinks(page: Page, part: "header" | "footer") {
  return page.locator(`${part} a`).evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
}

for (const url of PAGES) {
  test(`frame links on ${url} lead only to built pages and the single profile`, async ({ page }) => {
    await page.goto(url);
    const header = await frameLinks(page, "header");
    const footer = await frameLinks(page, "footer");
    // logo → home, catalog (catalog-browsing spec §5 Navigation), every social profile with
    // Instagram first, and on a language's page the same page in the other language (roadmap
    // step 5); the bilingual 404 has no language switch
    const isGlobal404 = !/^\/(ua|en)\//.test(url);
    const socials = [PROFILE, ...OTHER_SOCIALS];
    expect(header).toHaveLength(2 + socials.length + (isGlobal404 ? 0 : 1));
    expect(header[1]).toMatch(/^\/(ua|en)\/catalog\/$/);
    expect(header.slice(2, 2 + socials.length)).toEqual(socials);
    if (!isGlobal404)
      expect(header.at(-1)).toBe(
        url.startsWith("/en/") ? url.replace(/^\/en\//, "/ua/") : url.replace(/^\/ua\//, "/en/"),
      );
    expect(footer).toContain(PROFILE);
    for (const href of [...header, ...footer]) {
      if (href.startsWith("https://")) expect([PROFILE, ...OTHER_SOCIALS]).toContain(href);
      else expect(builtFile(href), `${url} → ${href}`).toBeDefined();
    }
    // every Instagram link on the page, Direct handoff included, uses the one handle
    const instagram = await page
      .locator('a[href*="instagram.com"], a[href*="ig.me"]')
      .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    for (const href of instagram) expect([PROFILE, DIRECT]).toContain(href);
  });
}

for (const url of PAGES.filter((u) => u !== "/404.html")) {
  test(`footer on ${url} shows the brand name and its pages in a column, no handle in words`, async ({ page }) => {
    const messages = url.startsWith("/en/") ? en : uk;
    await page.goto(url);
    const footer = page.locator("footer");
    await expect(footer).toContainText(uk.Site.brandName);
    await expect(footer).not.toContainText(`@${HANDLE}`);
    await expect(footer).not.toContainText(messages.Site.delivery);
    const [first, second] = await Promise.all(
      [messages.Site.deliveryLink, messages.Site.aboutLink].map((name) =>
        footer.getByRole("link", { name }).boundingBox(),
      ),
    );
    expect(second!.y).toBeGreaterThanOrEqual(first!.y + first!.height);
    expect(second!.x).toBe(first!.x);
  });
}

test("the logo leads to the home page of the current language", async ({ page }) => {
  for (const [url, home] of [
    [productUrl("uk", MADE_TO_ORDER!.slug), "/ua/"],
    [productUrl("en", MADE_TO_ORDER!.slug), "/en/"],
  ]) {
    await page.goto(url);
    await page.locator("header a").first().click();
    await expect(page).toHaveURL(new RegExp(`${home}$`));
    await expect(page.locator("header a").first()).toHaveAccessibleName(uk.Site.brandName);
  }
});

for (const url of ["/404.html", productUrl("uk", HIDDEN!.slug), "/ua/products/unknown-slug/"]) {
  test(`not-found view at ${url} is framed, bilingual and leaves no trace of the hidden product`, async ({ page }) => {
    await page.goto(url);
    await expect(page.locator("header")).toHaveCount(1);
    await expect(page.locator("footer")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(uk.NotFound.heading);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(en.NotFound.heading);
    // a page title in both languages (WCAG 2.4.2), and kept out of search results
    await expect(page).toHaveTitle(`${uk.NotFound.heading} · ${en.NotFound.heading} — ${uk.Site.brandName}`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    expect(await page.locator("header a").first().getAttribute("href")).toBe("/ua/");
    const footer = page.locator("footer");
    await expect(footer.locator("p[lang]")).toHaveCount(0);
    expect(await frameLinks(page, "footer")).toEqual([
      PROFILE,
      ...OTHER_SOCIALS,
      ...["/ua/delivery/", "/ua/about/", "/ua/"],
      ...["/en/delivery/", "/en/about/", "/en/"],
    ]);
    await expect(page.locator("body")).not.toContainText(HIDDEN!.title!.uk);
    expect(await page.content()).not.toContain(HIDDEN!.slug);
  });
}

// The header's social profiles: none on phones (the footer lists them), glyphs from 640 px,
// the networks' names from 1024 px; the header stays on one line at every width.
for (const [width, show] of [
  [375, "none"],
  [768, "glyphs"],
  [1280, "names"],
] as const) {
  test(`the header shows the social profiles as ${show} on one line at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/ua/catalog/");
    const header = page.locator("header");
    const box = (await header.boundingBox())!;
    expect(box.height).toBe(64);
    const list = header.getByRole("list", { name: uk.Site.social, includeHidden: true });
    const socials = list.getByRole("link", { includeHidden: true });
    await expect(socials).toHaveCount(1 + OTHER_SOCIALS.length);
    if (show === "none") await expect(list).toBeHidden();
    for (const link of await header.locator("a:visible").all()) {
      const b = (await link.boundingBox())!;
      expect(b.y).toBeGreaterThanOrEqual(box.y);
      expect(b.y + b.height).toBeLessThanOrEqual(box.y + box.height);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(width);
    }
    if (show !== "none") {
      for (const link of await socials.all()) {
        await expect(link).toHaveAccessibleName(/@/);
        await expect(link.locator("svg[data-social-glyph]")).toBeVisible({ visible: show === "glyphs" });
        await expect(link.locator("span")).toBeVisible({ visible: show === "names" });
      }
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
