import fs from "node:fs";
import path from "node:path";

// Each photo's real size and average colour, measured once before the build by
// scripts/photo-meta.ts (sharp is asynchronous and slow, ~5 s for the catalog, so pages never
// read the photos themselves). The size gives the true aspect ratio (the product page's `sizes`,
// the space reserved before a photo loads); the tint fills the photo's plate until it arrives.
// The file is a build artefact, never committed and never published (it names every photo,
// hidden products' included). Without it (unit tests, a photo added while `next dev` runs) a
// photo simply has no size or tint, and the pages fall back to their fixed frames.

export type PhotoMeta = { width: number; height: number; tint: string };

/** Where scripts/photo-meta.ts writes the measurements, keyed by public path (/images/…). */
export const PHOTO_META_FILE = path.join(".cache", "photo-meta.json");

let cache: Record<string, PhotoMeta> | undefined;

/** The measured photos, read once per process; empty when the file has not been generated. */
export function readPhotoMeta(): Record<string, PhotoMeta> {
  if (!cache) {
    const file = path.join(process.cwd(), PHOTO_META_FILE);
    cache = fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, PhotoMeta>) : {};
  }
  return cache;
}

/** A photo with its measurements, when they exist. */
export function withPhotoMeta<T extends { src: string }>(
  photo: T,
  meta: Record<string, PhotoMeta> = readPhotoMeta(),
): T & Partial<PhotoMeta> {
  return { ...photo, ...meta[photo.src] };
}
