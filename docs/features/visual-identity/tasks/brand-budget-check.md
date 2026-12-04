---
id: T3
title: "Write the fonts-plus-logo budget check over the built product page"
layer: "tests"
deps: []
blocks: ["T2", "T11"]
acs: []
files_hint: ["scripts/check-brand-budget.ts", "scripts/check-brand-budget.test.ts", "package.json"]
owner: "developer"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T3 — Write the fonts-plus-logo budget check over the built product page

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** — · **Blocks:** T2 — Self-host the brand fonts (the files are picked by measured size against this check), T11 — Wire the budgets into CI · **Wave:** 1 (ADR-0001: the check must exist before the font files are chosen).
- **Lane:** shares `package.json` with no other task in this feature — own lane.

## Why (user story)

> _US-02: See a leather workshop at first glance_
>
> **As a** search visitor
> **I want** the first screen to show the brand, the product and its price clearly
> **So that** I understand within seconds that this is a handmade leather workshop
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

This task builds the measurement that keeps the brand assets from slowing the first screen down.

## Inlined context

> | Fonts plus the logo in the first view (product photos excluded) | ≤ 150 KB | CI check summing the font files the built product page loads and the bytes of the inline logo (design ADR-0002: no separate logo file) |
>
> — `spec.md §6, NFR row, verbatim` · full text: [spec.md](../spec.md)

> The weight split (one variable file vs static weights per family) is chosen at implement by measured size against the 150 KB budget, so the budget check must exist before the files are picked.
>
> — `adr/0001, Consequences, Negative, verbatim` · full text: [adr/0001](../adr/0001-self-host-the-brand-fonts-with-next-font-local.md)

> | The fonts-plus-logo budget of 150 KB is tight for four weight and subset combinations | Medium | Write the budget check first; pick variable or static files by measured size; subset to Latin + Cyrillic only |
>
> — `sad.md §11, risk row 2, verbatim` · full text: [sad.md](../sad.md)

**Code fact (breakdown time):** scripts follow the pattern of `scripts/check-freshness.ts` (run through `node --import ./scripts/register-ts.mjs`, tested by a sibling `*.test.ts` picked up by Vitest's `scripts/**/*.test.ts`). The built product page is `out/uk/products/demo-bifold-wallet/index.html`; next/font emits fonts under `out/_next/static/media/` and preloads them with `<link rel="preload" as="font">`.

**Fallback:** read [spec.md](../spec.md) §6 and [adr/0001](../adr/0001-self-host-the-brand-fonts-with-next-font-local.md) in full. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

No spec §5 AC; this task enforces the spec §6 NFR row quoted above («Fonts plus the logo in the first view … ≤ 150 KB»), measured as: the bytes of every font file the built product page references (preload links and `@font-face` URLs in its CSS) plus the bytes of the inline `<svg>` of the logo in its HTML.

## Checklist

- [ ] RED: `scripts/check-brand-budget.test.ts` — on a fixture `out/`-like tree, the pure function sums referenced font files + the logo `<svg>` bytes and reports over/under 150 × 1024.
- [ ] GREEN: `scripts/check-brand-budget.ts` — read the built product page HTML, collect font URLs from preload links and from the linked CSS, stat each under `out/`, add the logo SVG byte length, print the breakdown, exit 1 over budget.
- [ ] `package.json` — add `"check:brand-budget"` running the script via `register-ts.mjs`.

## Edge cases

| Case | Behaviour |
|---|---|
| No logo `<svg>` in the page yet (before T12) | counts 0 bytes for the logo and says so in the output |
| A font URL referenced twice | counted once |
| `out/` missing (build not run) | exits 1 with «run `npm run build` first» |
| Total exactly 150 KB | passes (≤) |

## Definition of Done

- [ ] `npm test` passes the new unit tests for the summing function
- [ ] `npm run build && npm run check:brand-budget` prints the per-file breakdown and the total
- [ ] `npm run lint` + `npm run typecheck` clean
