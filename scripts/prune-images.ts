import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { loadCategories, loadProducts } from "../src/lib/content/index";
import { publishedCategories } from "../src/lib/content/listing";

// Runs after the build and the image optimizer (review F1, AC-05 / spec §6.1): a hidden product
// must be absent from everything the build publishes, so every product photo — original and
// optimized variants — that no VISIBLE product uses is removed from out/. A photo shared with a
// visible product stays. The optimizer's hash cache (it lists every file name) is removed too.
// Category photos (catalog-browsing ADR-0004, AC-09) get the same pass over their own folder:
// only the photos of published categories stay. The brand photo folder is never touched.

const PRODUCTS = "images/products";
const CATEGORIES = "images/categories";
const OPTIMIZED = "nextImageExportOptimizer";
const HASHES = "images/next-image-export-optimizer-hashes.json";

const stem = (file: string) => path.basename(file).replace(/\.[^.]+$/, "");

export type PruneOptions = {
  outDir: string;
  /** Product photos (`/images/products/…`) used by visible products. */
  keep: string[];
  /** Category photos (`/images/categories/…`) used by published categories. */
  keepCategories?: string[];
};

/** Removes unused product and category photos from `outDir`; returns the removed paths (relative, "/"). */
export function pruneImages({ outDir, keep, keepCategories = [] }: PruneOptions): string[] {
  const removed: string[] = [];
  const remove = (rel: string) => {
    fs.rmSync(path.join(outDir, rel), { force: true });
    removed.push(rel);
  };

  /** Keeps only the originals and optimizer variants of `photos` in one photo folder. */
  const pruneFolder = (folder: string, photos: string[]) => {
    const kept = new Set(photos.map(stem));
    const originals = path.join(outDir, folder);
    if (fs.existsSync(originals)) {
      for (const d of fs.readdirSync(originals, { withFileTypes: true })) {
        if (d.isFile() && !kept.has(stem(d.name))) remove(`${folder}/${d.name}`);
      }
    }
    const variants = path.join(outDir, folder, OPTIMIZED);
    if (fs.existsSync(variants)) {
      for (const d of fs.readdirSync(variants, { withFileTypes: true })) {
        const base = d.name.replace(/-opt-\d+\.[^.]+$/, "");
        if (d.isFile() && !kept.has(base)) remove(`${folder}/${OPTIMIZED}/${d.name}`);
      }
    }
  };

  pruneFolder(PRODUCTS, keep);
  pruneFolder(CATEGORIES, keepCategories);
  if (fs.existsSync(path.join(outDir, HASHES))) remove(HASHES);
  return removed;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const products = loadProducts();
  const keep = products.flatMap((p) => p.images.map((img) => img.src));
  const keepCategories = publishedCategories(loadCategories(), products).flatMap((c) => (c.image ? [c.image.src] : []));
  const removed = pruneImages({ outDir: path.join(process.cwd(), "out"), keep, keepCategories });
  console.log(`Prune: removed ${removed.length} unpublished image file(s) from out/.`);
}
