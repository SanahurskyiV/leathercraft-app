import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { PHOTO_META_FILE, type PhotoMeta } from "../src/lib/content/photo-meta";

// Runs before `next build` and `next dev`: measures every product photo once — its displayed size
// (EXIF orientation applied, as the image optimizer applies it) and its average colour — and
// writes them where the content layer reads them (src/lib/content/photo-meta.ts).

const FOLDERS = ["images/products"];
const PHOTO = /\.(?:jpe?g|png|webp|avif)$/i;

const hex = (n: number) => Math.round(n).toString(16).padStart(2, "0");

/** One photo: its size as displayed and its average colour as #rrggbb. */
export async function measurePhoto(file: string): Promise<PhotoMeta> {
  const { width = 0, height = 0, orientation = 1 } = await sharp(file).metadata();
  const turned = orientation >= 5; // EXIF 5–8: stored a quarter turn from how it is shown
  const { channels } = await sharp(file).resize(1, 1, { fit: "fill" }).removeAlpha().stats();
  const [r, g, b] = channels.map((c) => c.mean);
  return {
    width: turned ? height : width,
    height: turned ? width : height,
    tint: `#${hex(r)}${hex(g)}${hex(b)}`,
  };
}

/** Every photo under the public folders, keyed by its public path (/images/products/…). */
export async function measurePhotos(publicDir: string): Promise<Record<string, PhotoMeta>> {
  const entries = FOLDERS.flatMap((folder) => {
    const dir = path.join(publicDir, folder);
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir)
      .filter((f) => PHOTO.test(f))
      .sort()
      .map((f) => ({ src: `/${folder}/${f}`, file: path.join(dir, f) }));
  });
  const measured = await Promise.all(entries.map(async (e) => [e.src, await measurePhoto(e.file)] as const));
  return Object.fromEntries(measured);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const meta = await measurePhotos(path.join(process.cwd(), "public"));
  const out = path.join(process.cwd(), PHOTO_META_FILE);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(meta) + "\n");
  console.log(`Photo meta: measured ${Object.keys(meta).length} photo(s) into ${PHOTO_META_FILE}.`);
}
