import fs from "node:fs";
import path from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { describe, expect, it } from "vitest";

// Font-file check (spec AC-04, AC-06, AC-07; ADR-0001): the committed woff2 subsets cover
// Ukrainian Cyrillic and the figures and signs prices and sizes use, and Cormorant Garamond
// keeps its lining-figures (`lnum`) feature, so «1 800 грн» never shows old-style figures.

const FONTS = path.resolve(__dirname, "../app/fonts");
const SERIF = "cormorant-garamond-600.woff2";
const SANS = "montserrat-300-500.woff2";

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

const REQUIRED = [
  ...range("А", "Я"),
  ...range("а", "я"),
  ..."їєґіЇЄҐІ’ʼ«»×₴–—№“”‘•…™€",
  ...range("0", "9"),
  ...range("A", "Z"),
  ...range("a", "z"),
  // Latin-1 Supplement: the owner may write é, ü, ½ or ® in an English name or description
  // through /admin (review 2026-12-05 F3). The source fonts themselves lack two of its code
  // points: µ (Cormorant) and the invisible soft hyphen (Montserrat); the content check below
  // still fails if either ever appears in the content.
  ...range(" ", "ÿ").filter((ch) => ch !== "µ" && ch !== "­"),
];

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

describe.each([SERIF, SANS])("%s", (name) => {
  const tables = woff2Tables(fs.readFileSync(path.join(FONTS, name)));

  it("covers Ukrainian Cyrillic, Latin, figures and the price and size signs", () => {
    const cps = codePoints(tables.get("cmap")!);
    const missing = REQUIRED.filter((ch) => !cps.has(ch.codePointAt(0)!));
    expect(missing).toEqual([]);
  });

  it("has a glyph for every character in content/** and messages/*.json", () => {
    const cps = codePoints(tables.get("cmap")!);
    expect(contentCharacters().filter((ch) => !cps.has(ch.codePointAt(0)!))).toEqual([]);
  });

  it("is a Latin + Cyrillic subset only", () => {
    const cps = codePoints(tables.get("cmap")!);
    expect([...cps].filter((c) => c >= 0x0500 && c < 0x2000)).toEqual([]);
  });
});

describe("Cormorant Garamond", () => {
  it("keeps the lining-figures feature (lnum) for full-height numbers", () => {
    const tables = woff2Tables(fs.readFileSync(path.join(FONTS, SERIF)));
    expect(gsubFeatures(tables.get("GSUB"))).toContain("lnum");
  });
});

describe("font folder", () => {
  it("ships the OFL licence next to the font files", () => {
    expect(fs.readFileSync(path.join(FONTS, "OFL.txt"), "utf8")).toMatch(/SIL OPEN FONT LICENSE/i);
  });
});
