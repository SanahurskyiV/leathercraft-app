import fs from "node:fs";
import path from "node:path";
import type { Locale } from "@/i18n/routing";
import { contentDir, resolveLocalized } from "./localize";
import { siteSettingsSchema, type SiteSettings } from "./schema";

// Reads content/site.json — the brand-wide settings singleton. A missing or invalid file fails
// the build with the file and field named: every product page needs these values.

const SETTINGS_FILE = "site.json";

export type LocalizedSiteSettings = {
  instagramHandle: string;
  giftWrapping: string;
  threadsHandle?: string;
  tiktokHandle?: string;
};

/** Raw JSON of content/site.json, or null when the file is missing (for the publication gate). */
export function readRawSiteSettings(): { file: string; data: unknown } | null {
  const full = path.join(contentDir(), SETTINGS_FILE);
  if (!fs.existsSync(full)) return null;
  try {
    return { file: SETTINGS_FILE, data: JSON.parse(fs.readFileSync(full, "utf8")) as unknown };
  } catch {
    return { file: SETTINGS_FILE, data: undefined }; // not JSON: reported as a broken file
  }
}

export function loadSiteSettings(): SiteSettings {
  const full = path.join(contentDir(), SETTINGS_FILE);
  if (!fs.existsSync(full)) throw new Error(`content/${SETTINGS_FILE} is missing`);
  const result = siteSettingsSchema.safeParse(JSON.parse(fs.readFileSync(full, "utf8")));
  if (!result.success) {
    const fields = result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid content file content/${SETTINGS_FILE}: ${fields}`);
  }
  return result.data;
}

export function getSiteSettings(locale: Locale): LocalizedSiteSettings {
  const s = loadSiteSettings();
  return {
    instagramHandle: s.instagramHandle,
    giftWrapping: resolveLocalized(s.giftWrapping, locale),
    threadsHandle: s.threadsHandle,
    tiktokHandle: s.tiktokHandle,
  };
}
