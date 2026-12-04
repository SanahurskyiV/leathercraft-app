import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { loadProducts } from "../src/lib/content/index";

// Runs after the build and the image optimizer (review F1, AC-05 / spec §6.1): a hidden product
// must be absent from everything the build publishes, so every product photo — original and
// optimized variants — that no VISIBLE product uses is removed from out/. A photo shared with a
// visible product stays. The optimizer's hash cache (it lists every file name) is removed too.

const PRODUCTS = "images/products";
const VARIANTS = `${PRODUCTS}/nextImageExportOptimizer`;
const HASHES = "images/next-image-export-optimizer-hashes.json";

const stem = (file: string) => path.basename(file).replace(/\.[^.]+$/, "");

export type PruneOptions = { outDir: string; keep: string[] };

/** Removes unused product photos from `outDir`; returns the removed paths (relative, "/"). */
export function pruneImages({ outDir, keep }: PruneOptions): string[] {
  const kept = new Set(keep.map(stem));
  const removed: string[] = [];
  const remove = (rel: string) => {
    fs.rmSync(path.join(outDir, rel), { force: true });
    removed.push(rel);
  };

  const originals = path.join(outDir, PRODUCTS);
  if (fs.existsSync(originals)) {
    for (const d of fs.readdirSync(originals, { withFileTypes: true })) {
      if (d.isFile() && !kept.has(stem(d.name))) remove(`${PRODUCTS}/${d.name}`);
    }
  }
  const variants = path.join(outDir, VARIANTS);
  if (fs.existsSync(variants)) {
    for (const d of fs.readdirSync(variants, { withFileTypes: true })) {
      const base = d.name.replace(/-opt-\d+\.[^.]+$/, "");
      if (d.isFile() && !kept.has(base)) remove(`${VARIANTS}/${d.name}`);
    }
  }
  if (fs.existsSync(path.join(outDir, HASHES))) remove(HASHES);
  return removed;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const keep = loadProducts().flatMap((p) => p.images.map((img) => img.src));
  const removed = pruneImages({ outDir: path.join(process.cwd(), "out"), keep });
  console.log(`Prune: removed ${removed.length} unpublished image file(s) from out/.`);
}
