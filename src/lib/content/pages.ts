import fs from "node:fs";
import path from "node:path";
import type { Locale } from "@/i18n/routing";
import { contentDir, resolveLocalized } from "./localize";
import { pageSchema } from "./schema";

// Reads content/pages/<slug>.json — the text pages the owner edits in /admin (a files collection
// with exactly these pages). A missing or invalid file fails the build with the file and field
// named: every page is linked from the footer.

export const PAGE_SLUGS = ["delivery", "about"] as const;
export type PageSlug = (typeof PAGE_SLUGS)[number];

export type LocalizedPage = { slug: PageSlug; title: string; description: string; body: string };

export function getPage(slug: PageSlug, locale: Locale): LocalizedPage {
  const file = `pages/${slug}.json`;
  const full = path.join(contentDir(), file);
  if (!fs.existsSync(full)) throw new Error(`content/${file} is missing`);
  const result = pageSchema.safeParse(JSON.parse(fs.readFileSync(full, "utf8")));
  if (!result.success) {
    const fields = result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid content file content/${file}: ${fields}`);
  }
  const page = result.data;
  return {
    slug,
    title: resolveLocalized(page.title, locale),
    description: resolveLocalized(page.description, locale),
    body: resolveLocalized(page.body, locale),
  };
}
