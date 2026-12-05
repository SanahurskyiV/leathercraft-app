import fs from "node:fs";
import path from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { describe, expect, it } from "vitest";

// Font-file check (visual-identity AC-04, AC-06, AC-07; ADR-0001; warm-sand ADR-0005): the
// committed woff2 subsets cover Ukrainian Cyrillic and the figures and signs prices and sizes use,
// and the heading serif keeps its lining-figures (`lnum`) feature, so «1 800 грн» never shows
// old-style figures.

const FONTS = path.resolve(__dirname, "../app/fonts");
const SERIF = "playfair-display-500.woff2";
const SERIF_ITALIC = "playfair-display-italic-400-headline.woff2";
const SANS = "inter-400-600.woff2";
/** Each main file and the Latin-1 file a unicode-range face serves on demand (fonts.ts). */
const PAIRS = [
  [SERIF, "playfair-display-500-latin1.woff2"],
  [SANS, "inter-400-600-latin1.woff2"],
] as const;

// woff2 known-table tags (W3C WOFF2 §5.1), as far as this test needs them.
const KNOWN_TAGS = [
  "cmap",
  "head",
  "hhea",
  "hmtx",
  "maxp",
  "name",
  "OS/2",
  "post",
  "cvt ",
  "fpgm",
  "glyf",
  "loca",
  "prep",
  "CFF ",
  "VORG",
  "EBDT",
  "EBLC",
  "gasp",
  "hdmx",
  "kern",
  "LTSH",
  "PCLT",
  "VDMX",
  "vhea",
  "vmtx",
  "BASE",
  "GDEF",
  "GPOS",
  "GSUB",
];

function readBase128(buf: Buffer, pos: { at: number }): number {
  let value = 0;
  for (let i = 0; i < 5; i++) {
    const byte = buf[pos.at++];
    value = value * 128 + (byte & 0x7f);
    if (!(byte & 0x80)) return value;
  }
  throw new Error("bad UIntBase128");
}

/** The untransformed tables of a woff2 file, by tag. */
function woff2Tables(file: Buffer): Map<string, Buffer> {
  expect(file.toString("latin1", 0, 4)).toBe("wOF2");
  const numTables = file.readUInt16BE(12);
  const compressedLength = file.readUInt32BE(20);
  const pos = { at: 48 };
  const dir: { tag: string; length: number }[] = [];
  for (let i = 0; i < numTables; i++) {
    const flags = file[pos.at++];
    let tag = KNOWN_TAGS[flags & 0x3f] ?? `#${flags & 0x3f}`;
    if ((flags & 0x3f) === 63) {
      tag = file.toString("latin1", pos.at, pos.at + 4);
      pos.at += 4;
    }
    const version = flags >> 6;
    const origLength = readBase128(file, pos);
    const isGlyfLoca = tag === "glyf" || tag === "loca";
    const transformed = isGlyfLoca ? version === 0 : version !== 0;
    const length = transformed ? readBase128(file, pos) : origLength;
    dir.push({ tag, length });
  }
  const data = brotliDecompressSync(file.subarray(pos.at, pos.at + compressedLength));
  const tables = new Map<string, Buffer>();
  let offset = 0;
  for (const { tag, length } of dir) {
    tables.set(tag, data.subarray(offset, offset + length));
    offset += length;
  }
  return tables;
}

/** Every code point mapped by a format 4 or 12 cmap subtable. */
function codePoints(cmap: Buffer): Set<number> {
  const cps = new Set<number>();
  const n = cmap.readUInt16BE(2);
  for (let i = 0; i < n; i++) {
    const off = cmap.readUInt32BE(4 + i * 8 + 4);
    const format = cmap.readUInt16BE(off);
    if (format === 4) {
      const segX2 = cmap.readUInt16BE(off + 6);
      for (let s = 0; s < segX2; s += 2) {
        const end = cmap.readUInt16BE(off + 14 + s);
        const start = cmap.readUInt16BE(off + 16 + segX2 + s);
        for (let c = start; c <= end && c !== 0xffff; c++) cps.add(c);
      }
    } else if (format === 12) {
      const groups = cmap.readUInt32BE(off + 12);
      for (let g = 0; g < groups; g++) {
        const start = cmap.readUInt32BE(off + 16 + g * 12);
        const end = cmap.readUInt32BE(off + 20 + g * 12);
        for (let c = start; c <= end; c++) cps.add(c);
      }
    }
  }
  return cps;
}

function gsubFeatures(gsub: Buffer | undefined): string[] {
  if (!gsub) return [];
  const list = gsub.readUInt16BE(6);
  const count = gsub.readUInt16BE(list);
  return Array.from({ length: count }, (_, i) => gsub.toString("latin1", list + 2 + i * 6, list + 6 + i * 6));
}

const range = (a: string, b: string) =>
  Array.from({ length: b.codePointAt(0)! - a.codePointAt(0)! + 1 }, (_, i) =>
    String.fromCodePoint(a.codePointAt(0)! + i),
  );

/** The code points of the unicode-range src/app/fonts.ts declares on both Latin-1 faces. */
function latin1Range(): Set<number> {
  const src = fs.readFileSync(path.resolve(__dirname, "../app/fonts.ts"), "utf8");
  const values = [...src.matchAll(/prop: "unicode-range", value: "([^"]+)"/g)].map((m) => m[1]);
  expect(values).toHaveLength(PAIRS.length);
  expect(new Set(values).size).toBe(1);
  const cps = new Set<number>();
  for (const part of values[0].split(",")) {
    const [a, b = a] = part.trim().replace(/^U\+/, "").split("-");
    for (let c = parseInt(a, 16); c <= parseInt(b, 16); c++) cps.add(c);
  }
  return cps;
}
const LATIN1 = latin1Range();
const cp = (ch: string) => ch.codePointAt(0)!;

/** What the preloaded main files must carry: everything the demo catalog and the UI use. */
const REQUIRED = [
  ...range("А", "Я"),
  ...range("а", "я"),
  ..."їєґіЇЄҐІ’ʼ«»×–—№“”‘•…™€→ ",
  ...range("0", "9"),
  ...range("A", "Z"),
  ...range("a", "z"),
  ...range(" ", "~"),
];

// The rest of the Latin-1 Supplement: the owner may write é, ü, ½ or ® in an English name or
// description through /admin (review 2026-12-05 F3). It lives in the on-demand Latin-1 files
// (review 2026-12-05-2 N1). The source fonts themselves lack two of its code points: µ
// (Playfair Display) and the invisible soft hyphen (Inter); the content check below still fails
// if either ever appears in the content.
const REQUIRED_LATIN1 = [...LATIN1].map((c) => String.fromCodePoint(c)).filter((ch) => ch !== "µ" && ch !== "­");

/** Every visible character the owner's content and the UI messages can put on a page. */
function contentCharacters(): string[] {
  const root = path.resolve(__dirname, "../..");
  const files = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = path.join(dir, e.name);
      return e.isDirectory() ? files(p) : e.name.endsWith(".json") ? [p] : [];
    });
  const strings = (v: unknown): string[] =>
    typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : [];
  const text = [...files(path.join(root, "content")), ...files(path.join(root, "messages"))]
    .flatMap((f) => strings(JSON.parse(fs.readFileSync(f, "utf8"))))
    .join("");
  return [...new Set(text)].filter((ch) => !/\s/.test(ch) || ch === " ");
}

describe("the Latin-1 unicode-range", () => {
  it("is the Latin-1 Supplement minus the no-break space, «, » and ×", () => {
    const expected = range(" ", "ÿ")
      .map(cp)
      .filter((c) => ![0xa0, 0xab, 0xbb, 0xd7].includes(c));
    expect([...LATIN1].sort((a, b) => a - b)).toEqual(expected);
  });
});

// The hryvnia sign: Playfair Display has none, so only the text face must carry it; prices are
// written «грн», and the content check below fails if ₴ ever reaches the content.
const REQUIRED_SANS_ONLY = ["₴"];

describe.each(PAIRS)("%s + %s", (mainName, latin1Name) => {
  const main = codePoints(woff2Tables(fs.readFileSync(path.join(FONTS, mainName))).get("cmap")!);
  const latin1 = codePoints(woff2Tables(fs.readFileSync(path.join(FONTS, latin1Name))).get("cmap")!);

  it("main file covers Ukrainian Cyrillic, Latin, figures and the price and size signs", () => {
    expect(REQUIRED.filter((ch) => !main.has(cp(ch)))).toEqual([]);
    if (mainName === SANS) expect(REQUIRED_SANS_ONLY.filter((ch) => !main.has(cp(ch)))).toEqual([]);
  });

  it("main file leaves the Latin-1 range to the on-demand file", () => {
    expect([...main].filter((c) => LATIN1.has(c))).toEqual([]);
  });

  it("Latin-1 file covers its unicode-range and nothing else", () => {
    expect(REQUIRED_LATIN1.filter((ch) => !latin1.has(cp(ch)))).toEqual([]);
    expect([...latin1].filter((c) => !LATIN1.has(c))).toEqual([]);
  });

  it("has a glyph for every character in content/** and messages/*.json", () => {
    const covered = (c: number) => main.has(c) || (LATIN1.has(c) && latin1.has(c));
    expect(contentCharacters().filter((ch) => !covered(cp(ch)))).toEqual([]);
  });

  it("is a Latin + Cyrillic subset only", () => {
    expect([...main, ...latin1].filter((c) => c >= 0x0500 && c < 0x2000)).toEqual([]);
  });
});

describe("Playfair Display", () => {
  it("keeps the lining-figures feature (lnum) for full-height numbers", () => {
    const tables = woff2Tables(fs.readFileSync(path.join(FONTS, SERIF)));
    expect(gsubFeatures(tables.get("GSUB"))).toContain("lnum");
  });
});

// The italic is a headline subset (fonts.ts): it carries exactly the glyphs of the lines the site
// sets in italic, so a changed message cannot silently fall back to a system italic.
describe("Playfair Display Italic headline subset", () => {
  const read = (locale: string) =>
    JSON.parse(fs.readFileSync(path.resolve(__dirname, `../../messages/${locale}.json`), "utf8"));
  const [uk, en] = [read("uk"), read("en")];
  const italicText = [uk.Home.headingAccent, en.Home.headingAccent, en.NotFound.heading].join(" ");
  const glyphs = codePoints(woff2Tables(fs.readFileSync(path.join(FONTS, SERIF_ITALIC))).get("cmap")!);

  it("covers every character of the italic lines", () => {
    expect([...new Set(italicText)].filter((ch) => !glyphs.has(cp(ch)))).toEqual([]);
  });

  it("stays a small headline subset", () => {
    expect(fs.statSync(path.join(FONTS, SERIF_ITALIC)).size).toBeLessThan(8 * 1024);
  });

  it("is used only by the two italic lines in the code", () => {
    const users = ["src/features/catalog/components/home-view.tsx", "src/app/not-found.tsx"];
    const root = path.resolve(__dirname, "../..");
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const p = path.join(dir, e.name);
        return e.isDirectory() ? walk(p) : /\.tsx$/.test(e.name) ? [p] : [];
      });
    const found = walk(path.join(root, "src"))
      .filter((p) => fs.readFileSync(p, "utf8").includes("font-serif-italic"))
      .map((p) => path.relative(root, p).split(path.sep).join("/"));
    expect(found.sort()).toEqual(users.sort());
  });
});

describe("font folder", () => {
  it("ships the OFL licence next to the font files", () => {
    expect(fs.readFileSync(path.join(FONTS, "OFL.txt"), "utf8")).toMatch(/SIL OPEN FONT LICENSE/i);
  });
});
