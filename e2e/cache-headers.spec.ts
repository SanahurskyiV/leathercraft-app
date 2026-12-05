import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { SEGMENT } from "./locales";

// AC-10 (freshness): HTML revalidates on every request, hashed assets are immutable, and every
// page carries the build's commit id so a check can confirm which version is live.

const headersFile = path.join(process.cwd(), "out", "_headers");

/** Parses Cloudflare Pages `_headers` into { path pattern → header lines }. */
function parseHeaders(text: string): Record<string, string[]> {
  const rules: Record<string, string[]> = {};
  let current: string | undefined;
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith("#")) continue;
    if (!/^\s/.test(raw)) {
      current = raw.trim();
      rules[current] = [];
    } else if (current) {
      rules[current].push(raw.trim());
    }
  }
  return rules;
}

test("the build ships cache rules: HTML revalidates, hashed assets are immutable", () => {
  expect(fs.existsSync(headersFile), "out/_headers is missing").toBe(true);
  const rules = parseHeaders(fs.readFileSync(headersFile, "utf8"));
  expect(rules["/*"]).toContain("Cache-Control: public, max-age=0, must-revalidate");
  expect(rules["/_next/static/*"]).toContain("! Cache-Control");
  expect(rules["/_next/static/*"]).toContain("Cache-Control: public, max-age=31536000, immutable");
  // Review F7: optimized photo names are not content-hashed, so photos are never immutable.
  expect(rules["/images/products/*"]).toContain("! Cache-Control");
  expect(rules["/images/products/*"]).toContain("Cache-Control: public, max-age=600, stale-while-revalidate=86400");
  expect(rules["/images/products/nextImageExportOptimizer/*"]).toBeUndefined();
  // Category photos (catalog-browsing ADR-0004) get the same short lifetime as product photos.
  expect(rules["/images/categories/*"]).toContain("! Cache-Control");
  expect(rules["/images/categories/*"]).toContain("Cache-Control: public, max-age=600, stale-while-revalidate=86400");
});

for (const locale of ["uk", "en"] as const) {
  test(`every ${locale} page carries the build's commit id`, async ({ page }) => {
    await page.goto(`/${SEGMENT[locale]}/`);
    await expect(page.locator('meta[name="commit"]')).toHaveAttribute("content", /^([0-9a-f]{7,40}|unknown)$/);
  });
}
