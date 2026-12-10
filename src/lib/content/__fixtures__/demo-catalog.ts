import path from "node:path";
import { afterAll, beforeAll } from "vitest";

/**
 * The edge-case catalog: a content root (products/, categories/, site.json) that keeps the cases
 * the owner's real catalog does not have, so the content getters and the metadata builders stay
 * tested on them: a hidden draft (incomplete, future-dated), a sold-out product with a price in
 * the file, a made-to-order one with a lead time and embossing, an undated product, a long name
 * with ї, є, ґ and an apostrophe, a category named in Ukrainian only, a hidden-only category with
 * its own photo and an empty one. It is the demo catalog the site shipped with until the owner's
 * photos replaced it (2026-12-10). Its photos are not in public/: only the JSON is read.
 */
export const DEMO_CATALOG = path.join(__dirname, "demo-catalog");

/** Points the content functions at the edge-case catalog for the enclosing describe block. */
export function useDemoCatalog() {
  let before: string | undefined;
  beforeAll(() => {
    before = process.env.CONTENT_DIR;
    process.env.CONTENT_DIR = DEMO_CATALOG;
  });
  afterAll(() => {
    if (before === undefined) delete process.env.CONTENT_DIR;
    else process.env.CONTENT_DIR = before;
  });
}
