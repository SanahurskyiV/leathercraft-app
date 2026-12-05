import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BUDGET_BYTES, measureBrandBudget } from "./check-brand-budget";

// Fonts + inline logo budget (spec §6 NFR: ≤ 150 KB; ADR-0001, ADR-0002).

let out: string;
const PAGE = "uk/products/demo/index.html";

function write(rel: string, content: string | Buffer) {
  const p = path.join(out, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
}

function page(body: string) {
  write(
    PAGE,
    `<!DOCTYPE html><html><head>
<link rel="preload" href="/_next/static/media/serif.woff2" as="font" type="font/woff2" crossorigin=""/>
<link rel="stylesheet" href="/_next/static/chunks/app.css" data-precedence="next"/>
</head><body>${body}</body></html>`,
  );
}

beforeAll(() => {
  out = fs.mkdtempSync(path.join(os.tmpdir(), "brand-budget-"));
  write("_next/static/media/serif.woff2", Buffer.alloc(30_000));
  write("_next/static/media/sans.woff2", Buffer.alloc(40_000));
  write("_next/static/media/unused.woff2", Buffer.alloc(99_000));
  write(
    "_next/static/chunks/app.css",
    "@font-face{src:url(../media/serif.woff2) format('woff2')}@font-face{src:url(/_next/static/media/sans.woff2)}",
  );
});

afterAll(() => fs.rmSync(out, { recursive: true, force: true }));

describe("measureBrandBudget", () => {
  it("sums each referenced font file once and counts no logo when the page has none", () => {
    page("<header><span data-brand-logo>Pundyk</span></header>");
    const r = measureBrandBudget(out, PAGE);
    expect(r.fonts.map((f) => f.file).sort()).toEqual([
      "_next/static/media/sans.woff2",
      "_next/static/media/serif.woff2",
    ]);
    expect(r.logoBytes).toBe(0);
    expect(r.total).toBe(70_000);
    expect(r.ok).toBe(true);
    expect(r.report).toMatch(/no inline logo/);
  });

  it("adds the bytes of the inline wordmark svg", () => {
    const svg = `<svg data-wordmark="" role="img" fill="currentColor"><path d="${"M0 0".repeat(100)}"/></svg>`;
    page(`<span data-brand-logo>${svg}</span><svg><path d="ignored"/></svg>`);
    const r = measureBrandBudget(out, PAGE);
    expect(r.logoBytes).toBe(Buffer.byteLength(svg));
    expect(r.total).toBe(70_000 + Buffer.byteLength(svg));
  });

  it("passes at exactly the budget and fails one byte over it", () => {
    page(`<svg data-wordmark="">${"x".repeat(BUDGET_BYTES - 70_000 - 28)}</svg>`);
    expect(measureBrandBudget(out, PAGE).total).toBe(BUDGET_BYTES);
    expect(measureBrandBudget(out, PAGE).ok).toBe(true);
    page(`<svg data-wordmark="">${"x".repeat(BUDGET_BYTES - 70_000 - 27)}</svg>`);
    expect(measureBrandBudget(out, PAGE).ok).toBe(false);
    expect(BUDGET_BYTES).toBe(150 * 1024);
  });

  it("asks for a build when the page is missing", () => {
    expect(() => measureBrandBudget(path.join(out, "nope"), PAGE)).toThrow(/npm run build/);
  });
});
