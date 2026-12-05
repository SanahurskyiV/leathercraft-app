---
id: T11
title: "Collect the site-wide 404 in Lighthouse with per-URL assertions and run the brand budget check in CI"
layer: "wiring"
deps: ["T3", "T7"]
blocks: []
acs: ["AC-04"]
files_hint: ["lighthouserc.json", ".github/workflows/ci.yml", "scripts/ci-workflow.test.ts"]
owner: "developer"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T11 — Collect the site-wide 404 in Lighthouse with per-URL assertions and run the brand budget check in CI

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T3 — Write the fonts-plus-logo budget check, T7 — Render the frame in the site-wide 404 · **Blocks:** — · **Wave:** 5.
- **Lane:** own lane.

## Why (user story)

> _US-02: See a leather workshop at first glance_
>
> **As a** search visitor
> **I want** the first screen to show the brand, the product and its price clearly
> **So that** I understand within seconds that this is a handmade leather workshop
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

This task makes CI fail when the look costs page speed, weight, stability or accessibility.

## Inlined context

> The only CI change is that `lighthouserc.json` also collects the site-wide "page not found" view (§10 QG-1), with the assertions split per URL (`assertMatrix`): LCP, weight and accessibility on both pages, the SEO score of 1 on the product page only (§11).
>
> — `sad.md §7, Deployment view, verbatim` · full text: [sad.md](../sad.md)

> | Largest Contentful Paint, mobile | product page ≤ 2.9 s, site-wide 404 ≤ 2.5 s (revised 2026-12-05; was ≤ 2.5 s when this task was written) | Lighthouse mobile in CI on the product page and the site-wide "page not found" view |
> | First-view page weight including fonts and logo | ≤ 500 KB (unchanged) | Lighthouse transfer-size audit in CI on the same two pages |
> | Layout shift when fonts arrive | CLS ≤ 0.1 | Lighthouse in CI; e2e with font requests delayed … |
> | Accessibility | Lighthouse score ≥ 95 | Lighthouse in CI |
>
> — `spec.md §6, NFR rows, abridged` · full text: [spec.md](../spec.md)

**Code fact:** `lighthouserc.json` collects only `http://localhost/uk/products/demo-bifold-wallet/` with `largest-contentful-paint ≤ 2500`, `total-byte-weight ≤ 512000`, accessibility ≥ 0.95, SEO ≥ 1. CI order: lint → typecheck → test → publication gate → build → e2e → Lighthouse; `scripts/ci-workflow.test.ts` asserts the workflow's steps.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-04 — error

> **Given** the brand's fonts fail to load or load slowly, or the logo is not available (it is inline in the page, design ADR-0002)
> **When** a visitor opens a product page
> **Then** the text is readable at once in a fallback typeface sized to match the brand typefaces, which always replace it once they arrive; the brand name shows as text in a logo area of fixed size until the logo is shown, and stays if it is not available; the header keeps its height and nothing overlaps, and any movement stays within the layout-shift budget in §6
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

This task owns the Lighthouse CLS ≤ 0.1 assertion; plus the §6 weight/LCP/accessibility rows on the 404.

## Checklist

- [ ] `lighthouserc.json` — add `http://localhost/404.html`; replace `assertions` with `assertMatrix`: LCP ≤ 2900 on the product page and ≤ 2500 on the 404 (spec §6, revised 2026-12-05), both URLs get total-byte-weight ≤ 512000, `cumulative-layout-shift` ≤ 0.1, accessibility ≥ 0.95; the product URL alone keeps SEO ≥ 1.
- [ ] `.github/workflows/ci.yml` — a «Brand budget» step `npm run check:brand-budget` after build.
- [ ] `scripts/ci-workflow.test.ts` — assert the new step and its position (after build).

## Edge cases

| Case | Behaviour |
|---|---|
| The 404 has no title/description | SEO not asserted on it (per-URL split) |
| Fonts + logo over 150 KB | the Brand budget step fails CI |

## Definition of Done

- [ ] `npm test` passes the updated workflow test
- [ ] `npx --yes @lhci/cli@0.16.1 autorun` passes locally on a fresh build for both URLs
- [ ] `npm run lint` + `npm run typecheck` clean
