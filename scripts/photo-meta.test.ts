import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { withPhotoMeta } from "../src/lib/content/photo-meta";
import { measurePhotos } from "./photo-meta";

// The photos' real size and average colour, measured before the build (photo-meta.ts).

async function photo(dir: string, name: string, width: number, height: number, orientation?: number) {
  const file = path.join(dir, "images/products", name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let img = sharp({ create: { width, height, channels: 3, background: { r: 200, g: 100, b: 50 } } }).jpeg();
  if (orientation) img = img.withMetadata({ orientation });
  await img.toFile(file);
}

describe("measurePhotos", () => {
  it("gives each photo its displayed size and average colour, keyed by public path", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "photo-meta-"));
    await photo(dir, "bag-1.jpg", 40, 50);
    await photo(dir, "bag-2.jpg", 60, 40);
    fs.writeFileSync(path.join(dir, "images/products/notes.txt"), "not a photo");

    const meta = await measurePhotos(dir);

    expect(Object.keys(meta)).toEqual(["/images/products/bag-1.jpg", "/images/products/bag-2.jpg"]);
    expect(meta["/images/products/bag-1.jpg"]).toMatchObject({ width: 40, height: 50 });
    expect(meta["/images/products/bag-2.jpg"]).toMatchObject({ width: 60, height: 40 });
    // JPEG shifts a flat colour by a step or two.
    const tint = meta["/images/products/bag-1.jpg"].tint;
    expect(tint).toMatch(/^#[0-9a-f]{6}$/);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(tint.slice(i, i + 2), 16));
    expect(Math.abs(r - 200) + Math.abs(g - 100) + Math.abs(b - 50)).toBeLessThan(12);
  });

  it("swaps the size of a photo stored a quarter turn from how it is shown (EXIF 6)", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "photo-meta-"));
    await photo(dir, "turned.jpg", 60, 40, 6);
    const meta = await measurePhotos(dir);
    expect(meta["/images/products/turned.jpg"]).toMatchObject({ width: 40, height: 60 });
  });
});

describe("withPhotoMeta", () => {
  const meta = { "/images/products/a.jpg": { width: 3, height: 4, tint: "#abcdef" } };

  it("adds the measurements of a measured photo", () => {
    expect(withPhotoMeta({ src: "/images/products/a.jpg", alt: "A" }, meta)).toEqual({
      src: "/images/products/a.jpg",
      alt: "A",
      width: 3,
      height: 4,
      tint: "#abcdef",
    });
  });

  it("leaves an unmeasured photo as it is", () => {
    expect(withPhotoMeta({ src: "/images/products/b.jpg", alt: "B" }, meta)).toEqual({
      src: "/images/products/b.jpg",
      alt: "B",
    });
  });
});
