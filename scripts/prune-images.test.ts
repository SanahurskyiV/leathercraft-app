import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { pruneImages } from "./prune-images";

// Review F1 / AC-05, spec §6.1: a hidden product must be absent from everything the build
// publishes — its photos and their optimized variants included.

function outDir(files: string[]): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "prune-"));
  for (const f of files) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), "x");
  }
  return dir;
}

const list = (dir: string) =>
  fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => path.relative(dir, path.join(d.parentPath, d.name)).split(path.sep).join("/"))
    .sort();

describe("pruneImages", () => {
  it("removes photos and variants no visible product uses, keeps the rest", () => {
    const dir = outDir([
      "images/products/shown-1.jpg",
      "images/products/shown-10.jpg",
      "images/products/hidden-1.jpg",
      "images/products/nextImageExportOptimizer/shown-1-opt-640.WEBP",
      "images/products/nextImageExportOptimizer/shown-1-opt-10.WEBP",
      "images/products/nextImageExportOptimizer/shown-10-opt-640.WEBP",
      "images/products/nextImageExportOptimizer/hidden-1-opt-640.WEBP",
      "images/products/nextImageExportOptimizer/hidden-1-opt-10.WEBP",
      "images/next-image-export-optimizer-hashes.json",
      "uk/index.html",
    ]);
    const removed = pruneImages({ outDir: dir, keep: ["/images/products/shown-1.jpg"] });
    expect(list(dir)).toEqual([
      "images/products/nextImageExportOptimizer/shown-1-opt-10.WEBP",
      "images/products/nextImageExportOptimizer/shown-1-opt-640.WEBP",
      "images/products/shown-1.jpg",
      "uk/index.html",
    ]);
    expect(removed).toContain("images/products/hidden-1.jpg");
    expect(removed).toContain("images/next-image-export-optimizer-hashes.json");
  });

  it("keeps a photo shared by a hidden and a visible product", () => {
    const dir = outDir(["images/products/shared.jpg", "images/products/nextImageExportOptimizer/shared-opt-640.WEBP"]);
    pruneImages({ outDir: dir, keep: ["/images/products/shared.jpg"] });
    expect(list(dir)).toHaveLength(2);
  });
});
