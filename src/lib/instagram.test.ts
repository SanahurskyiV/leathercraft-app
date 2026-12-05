import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { directUrl, profileUrl } from "./instagram";

// The Instagram profile and Direct URLs are built in one place (visual-identity AC-07: one
// profile everywhere; review 2026-12-05 F9), so the header, footer and Direct handoff cannot drift.

const ROOT = process.cwd();

function sources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return sources(p);
    return /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [p] : [];
  });
}

describe("Instagram URLs", () => {
  it("builds the profile and Direct URLs from the handle", () => {
    expect(profileUrl("pundyk_leathercraft")).toBe("https://www.instagram.com/pundyk_leathercraft/");
    expect(directUrl("pundyk_leathercraft")).toBe("https://ig.me/m/pundyk_leathercraft");
  });

  it("no other source file formats an Instagram URL", () => {
    const own = path.join("src", "lib", "instagram.ts");
    const hits = sources(path.join(ROOT, "src"))
      .map((p) => path.relative(ROOT, p))
      .filter((rel) => rel !== own)
      .filter((rel) => /instagram\.com\/\$\{|ig\.me\/m\/\$\{/.test(fs.readFileSync(path.join(ROOT, rel), "utf8")));
    expect(hits).toEqual([]);
  });
});
