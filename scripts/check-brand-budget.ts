import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Brand budget check (spec §6 NFR, sad §10 QG-1): the font files the built product page loads
// plus the bytes of its inline wordmark <svg data-wordmark> (ADR-0002: no separate logo file)
// must stay within 150 KB. Font URLs come from the page's preload links and from the
// @font-face rules of the stylesheets it links. Each file is counted once.

export const BUDGET_BYTES = 150 * 1024;
export const PRODUCT_PAGE = "uk/products/demo-bifold-wallet/index.html";

const FONT_EXT = /\.(?:woff2?|ttf|otf)(?:[?#].*)?$/i;

export type BrandBudget = {
  fonts: { file: string; bytes: number }[];
  logoBytes: number;
  total: number;
  ok: boolean;
  report: string;
};

/** Resolve a URL found in `fromFile` (relative to out/) to a path relative to out/. */
function toOutPath(url: string, fromFile: string): string | undefined {
  if (/^(?:[a-z]+:)?\/\//i.test(url) || url.startsWith("data:")) return undefined;
  const clean = url.replace(/[?#].*$/, "");
  const rel = clean.startsWith("/") ? clean.slice(1) : path.posix.join(path.posix.dirname(fromFile), clean);
  return path.posix.normalize(rel);
}

function read(outDir: string, rel: string): string {
  return fs.readFileSync(path.join(outDir, rel), "utf8");
}

export function measureBrandBudget(outDir: string, pagePath = PRODUCT_PAGE): BrandBudget {
  if (!fs.existsSync(path.join(outDir, pagePath))) {
    throw new Error(`${pagePath} not found in ${outDir}: run \`npm run build\` first`);
  }
  const html = read(outDir, pagePath);
  const fontFiles = new Set<string>();

  for (const [tag] of html.matchAll(/<link\b[^>]*>/g)) {
    const href = /\bhref="([^"]+)"/.exec(tag)?.[1];
    if (!href) continue;
    const rel = toOutPath(href, pagePath);
    if (!rel) continue;
    if (/\brel="preload"/.test(tag) && FONT_EXT.test(href)) fontFiles.add(rel);
    if (/\brel="stylesheet"/.test(tag) && fs.existsSync(path.join(outDir, rel))) {
      const css = read(outDir, rel);
      for (const m of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
        const font = FONT_EXT.test(m[1]) ? toOutPath(m[1], rel) : undefined;
        if (font) fontFiles.add(font);
      }
    }
  }

  const fonts = [...fontFiles].sort().map((file) => ({
    file,
    bytes: fs.existsSync(path.join(outDir, file)) ? fs.statSync(path.join(outDir, file)).size : 0,
  }));
  const svg = /<svg\b[^>]*\bdata-wordmark\b[\s\S]*?<\/svg>/.exec(html)?.[0];
  const logoBytes = svg ? Buffer.byteLength(svg) : 0;
  const total = fonts.reduce((sum, f) => sum + f.bytes, 0) + logoBytes;
  const ok = total <= BUDGET_BYTES;
  const kb = (n: number) => `${(n / 1024).toFixed(1)} KB`;
  const report = [
    ...fonts.map((f) => `  font  ${kb(f.bytes).padStart(9)}  ${f.file}`),
    `  logo  ${kb(logoBytes).padStart(9)}  ${svg ? "inline <svg data-wordmark>" : "no inline logo yet (text fallback)"}`,
    `  total ${kb(total).padStart(9)}  / budget ${kb(BUDGET_BYTES)} → ${ok ? "OK" : "OVER BUDGET"}`,
  ].join("\n");
  return { fonts, logoBytes, total, ok, report };
}

function main(): number {
  try {
    const result = measureBrandBudget(path.resolve("out"));
    console.log(`Brand budget (fonts + inline logo) for ${PRODUCT_PAGE}:\n${result.report}`);
    return result.ok ? 0 : 1;
  } catch (error) {
    console.error((error as Error).message);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
