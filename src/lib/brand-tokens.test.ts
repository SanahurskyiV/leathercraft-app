import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Brand tokens guard (visual-identity AC-06, AC-08, ADR-0003; warm-sand spec §6, ADR-0005).
// 1. Contrast of exactly the colour pairs in use, read from the shipped globals.css.
// 2. No raw colour or typeface value anywhere in src/ outside the allow-list.

const ROOT = path.resolve(__dirname, "../..");
const GLOBALS = path.join(ROOT, "src/app/globals.css");

function themeTokens(css: string): Map<string, string> {
  const block = css.match(/@theme\s*\{([\s\S]*?)\n\}/);
  if (!block) throw new Error("no @theme block in globals.css");
  const tokens = new Map<string, string>();
  for (const m of block[1].matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) tokens.set(m[1], m[2].trim());
  return tokens;
}

function resolveColor(tokens: Map<string, string>, name: string): string {
  let value = tokens.get(`color-${name}`);
  for (let hops = 0; value && hops < 5; hops++) {
    const ref = value.match(/^var\(--([\w-]+)\)$/);
    if (!ref) break;
    value = tokens.get(ref[1]);
  }
  if (!value || !/^#[0-9a-fA-F]{6}$/.test(value)) {
    throw new Error(`--color-${name} does not resolve to a #rrggbb palette value (got ${value})`);
  }
  return value;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Exactly the pairs in use, as role tokens: [foreground, background, floor]. Porcelain is the page, white the card plates,
// sand the photo plates; oxblood is the button, the footer and the Direct strip (owner's revision
// of 2026-12-05).
const PAIRS: [string, string, number][] = [
  ["foreground", "background", 4.5], // ink text on the porcelain page
  ["foreground", "surface", 4.5], // ink card names on the white plates
  ["accent", "surface", 4.5], // oxblood prices on the white plates
  ["foreground", "highlight", 4.5], // ink text on linen
  ["muted-foreground", "background", 4.5], // secondary text on white
  ["muted-foreground", "highlight", 4.5], // secondary text on linen
  ["primary-foreground", "primary", 4.5], // white on the oxblood button and footer
  ["primary-muted-foreground", "primary", 4.5], // sand secondary text in the footer
  ["accent", "background", 4.5], // oxblood text (hero rail, headings, prices, labels) on white
  ["accent", "highlight", 4.5], // oxblood text on linen
  ["accent-foreground", "accent", 4.5], // white on the oxblood Direct strip
  ["primary", "background", 3], // the oxblood button against white (non-text contrast)
  ["border", "background", 3], // button and label outlines on white
  ["border", "highlight", 3], // button and label outlines on linen
];

describe("brand palette and role tokens", () => {
  const css = fs.readFileSync(GLOBALS, "utf8");
  const tokens = themeTokens(css);

  it("holds the brand palette of direction B exactly", () => {
    expect(tokens.get("color-white")?.toUpperCase()).toBe("#FFFFFF");
    expect(tokens.get("color-porcelain")?.toUpperCase()).toBe("#F7F5F2");
    expect(tokens.get("color-linen")?.toUpperCase()).toBe("#EFE7DC");
    expect(tokens.get("color-sand")?.toUpperCase()).toBe("#D9C7B0");
    expect(tokens.get("color-oxblood")?.toUpperCase()).toBe("#6B1E1A");
    expect(tokens.get("color-ink")?.toUpperCase()).toBe("#2A1F18");
  });

  it("drops the cancelled terracotta and cream completely", () => {
    expect(css).not.toMatch(/terracotta|cream|cognac|#8c1f02|#fff4c5|#9a5a2b/i);
  });

  it("resets Tailwind's default palette before the brand tokens", () => {
    expect(css).toMatch(/--color-\*\s*:\s*initial\s*;/);
  });

  it("points the colour roles at the palette", () => {
    const role = (n: string) => tokens.get(`color-${n}`);
    expect(role("background")).toBe("var(--color-porcelain)");
    expect(role("surface")).toBe("var(--color-white)");
    expect(role("foreground")).toBe("var(--color-ink)");
    expect(role("primary")).toBe("var(--color-oxblood)");
    expect(role("primary-foreground")).toBe("var(--color-white)");
    expect(role("accent")).toBe("var(--color-oxblood)");
    expect(role("highlight")).toBe("var(--color-linen)");
    expect(role("muted")).toBe("var(--color-sand)");
  });

  it.each(PAIRS)("%s on %s keeps a contrast of at least %s:1", (fg, bg, floor) => {
    const ratio = contrast(resolveColor(tokens, fg), resolveColor(tokens, bg));
    expect(ratio, `${fg} on ${bg} = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(floor);
  });

  it("sets full-height figures once on the body", () => {
    const body = css.match(/\nbody\s*\{([^}]*)\}/);
    expect(body?.[1]).toMatch(/font-variant-numeric\s*:\s*lining-nums/);
    expect(css.match(/lining-nums/g)).toHaveLength(1);
  });
});

// --- raw-value guard -------------------------------------------------------

const ALLOW = new Set(["src/app/globals.css", "src/app/fonts.ts", "src/components/brand-logo.tsx"]);

const RULES: [string, RegExp][] = [
  ["hex colour", /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/],
  ["colour function", /\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color-mix)\(/],
  [
    "arbitrary colour utility",
    // a hex/function/var value, or a bare word such as [red] or [tomato] (a named colour);
    // CSS-wide keywords and currentColor are not raw colours
    /\b(?:bg|text|border(?:-[trblxyse])?|fill|stroke|ring(?:-offset)?|outline|decoration|shadow|accent|caret|from|via|to|divide|placeholder)-\[(?:#|rgb|hsl|oklch|color:|var\(|(?!(?:inherit|initial|unset|currentColor|transparent)\])[a-zA-Z]+\])/,
  ],
  [
    "colour variable shorthand",
    // Tailwind 4's bg-(--x) / text-(color:--x): the same as bg-[var(--x)], which the rule above flags
    /\b(?:bg|text|border(?:-[trblxyse])?|fill|stroke|ring(?:-offset)?|outline|decoration|shadow|accent|caret|from|via|to|divide|placeholder)-\((?:color:)?--/,
  ],
  [
    "arbitrary colour property",
    /\[(?:color|background(?:-color)?|border(?:-[a-z]+)?-color|fill|stroke|outline-color|text-decoration-color|caret-color|accent-color):/,
  ],
  ["arbitrary font utility", /\bfont-\[/],
  ["inline colour style", /style=\{\{[^}]*\b(?:color|background|backgroundColor|borderColor|fill)\s*:/],
  ["inline font style", /\bfontFamily\s*:/],
  [
    "literal font family",
    /\b(?:Cormorant|Montserrat|Playfair|Inter|Georgia|Helvetica|Arial|Roboto|Times New Roman|Segoe UI)\b|\b(?:ui-)?(?:sans-serif|serif|monospace)\b(?=["',;])/,
  ],
];

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "__fixtures__" || e.name === "fonts" ? [] : walk(p);
    return /\.(?:tsx?|css)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [p] : [];
  });
}

export function findRawValues(file: string, text: string): string[] {
  return text
    .split("\n")
    .flatMap((line, i) =>
      RULES.filter(([, re]) => re.test(line)).map(([what]) => `${file}:${i + 1} ${what}: ${line.trim()}`),
    );
}

describe("raw colour and typeface guard", () => {
  it("catches each kind of raw value (self-check of the patterns)", () => {
    const samples = [
      'className="bg-[#6B1E1A]"',
      "color: #fff;",
      "background: rgb(1, 2, 3)",
      "x: oklch(0.4 0.1 50)",
      "style={{ color: x }}",
      "fontFamily: x",
      'font: "Montserrat"',
      'font: "Playfair Display"',
      'font: "Inter"',
      'className="font-[Georgia]"',
      'className="text-[red]"',
      'className="bg-[tomato]"',
      'className="border-[navy]"',
      'className="[color:red]"',
      'className="[background-color:papayawhip]"',
      'className="bg-(--brand-red)"',
      'className="text-(color:--x)"',
      'className="border-t-(--line)"',
      'className="ring-offset-[red]"',
      'className="ring-offset-[#fff]"',
    ];
    for (const s of samples) expect(findRawValues("x.tsx", s), s).not.toHaveLength(0);
    expect(findRawValues("x.tsx", 'className="font-serif text-primary bg-highlight"')).toHaveLength(0);
    expect(findRawValues("x.tsx", 'href="#direct-handoff"')).toHaveLength(0);
    // lengths, numbers and keywords in arbitrary values are not colours
    for (const ok of [
      'className="text-[15px]"',
      'className="border-[3px]"',
      'className="max-h-[60vh]"',
      'className="[overflow-wrap:anywhere]"',
      'className="outline-[2px]"',
      'className="shadow-[0_1px_2px_var(--shadow)]"',
      'className="ring-offset-[2px]"',
      'className="w-(--sidebar-width)"',
    ])
      expect(findRawValues("x.tsx", ok), ok).toHaveLength(0);
  });

  it("finds no raw colour or typeface value in src/ outside the allow-list", () => {
    const hits = walk(path.join(ROOT, "src"))
      .map((p) => path.relative(ROOT, p).split(path.sep).join("/"))
      .filter((rel) => !ALLOW.has(rel))
      .flatMap((rel) => findRawValues(rel, fs.readFileSync(path.join(ROOT, rel), "utf8")));
    expect(hits).toEqual([]);
  });
});
