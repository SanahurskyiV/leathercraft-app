---
id: T12
title: "Insert the owner's outlined wordmark into BrandLogo and get her sign-off"
layer: "ui"
deps: ["T4"]
blocks: []
acs: ["AC-01", "AC-02", "AC-03"]
files_hint: ["src/components/brand-logo.tsx", "src/components/brand-logo.test.ts", "e2e/site-frame.spec.ts"]
owner: "developer (asks the business owner)"
estimate: "S"
context_budget: "M"
status: "blocked"
step: "external — waits for the owner's outlined SVG wordmark (spec §8 OQ 1)"
---

# T12 — Insert the owner's outlined wordmark into BrandLogo and get her sign-off

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T4 — Build BrandLogo · **external:** the owner's SVG files (spec §8 OQ 1) · **Blocks:** — · **Wave:** 3 at the earliest; runs whenever the files arrive.
- **Lane:** shares `src/components/brand-logo.tsx` with T4 — serialized after it.

## Why (user story)

> _US-01: Recognise the brand from Instagram_
>
> **As a** social follower
> **I want** the page I open from a shared link to look like the brand I follow
> **So that** I trust it is the same workshop and carry on to buy
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

This task puts the owner's real wordmark where AC-01 expects it.

## Inlined context

> Will the business owner export the logo (wordmark "PUNDYK" + "leathercraft") as a transparent image in cream and terracotta? Design … needs it as an SVG with the lettering converted to outlines; one colour is enough, because the site colours it through a token. If only a PNG is available, it is traced into vectors and the owner confirms the result. … AC-01, AC-02 and AC-03 cannot pass without the files, so this blocks `sdd:implement`
>
> — `spec.md §8, OQ 1, abridged` · full text: [spec.md](../spec.md)

> **Hard rule:** Licence misuse: the logo's commercial typeface is never embedded; only the owner's exported logo image is shown.
>
> — `spec.md §6.1, abuse case, verbatim` · full text: [spec.md](../spec.md)

> The SVG bytes repeat in every page's HTML … §10 QG-1 counts it inside the 150 KB budget.
>
> — `adr/0002, Consequences, Negative, abridged` · full text: [adr/0002](../adr/0002-inline-the-wordmark-as-svg-markup.md)

**If the files are not there:** stop with `status: blocked`, `step: "SELECT — waiting for the owner's SVG (spec §8 OQ 1)"`. Never draw or approximate the wordmark.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-01 — happy path

> **Given** a social follower opens a shared link to a published product on a phone
> **When** the page appears
> **Then** the follower sees a terracotta header with the cream logo, a white page, terracotta headings in the heading typeface and prices, and the product as before
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-02 — happy path

> **Given** a search visitor opens a published in-stock product on a phone screen 375 by 667 points or a computer screen 1280 by 800
> **When** the first screen appears, before any scrolling
> **Then** the visitor sees the logo, the whole main photo, the product name and its price, and the header fits on one line with no sideways scrolling
>
> — `spec.md §5, AC-02, verbatim` · full text: [spec.md](../spec.md)

### AC-03 — happy path

> **Given** a visitor is on any page of the site
> **When** the visitor looks at the header and the footer
> **Then** the header shows the logo, which leads to the home page, and a link to the brand's Instagram profile; the footer shows the brand name, the same Instagram profile and the delivery note already used on product pages, and neither links to a page that does not exist yet
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Check the SVG: paths only (no `<text>`, `<font>`, `@font-face`, embedded raster), a `viewBox`, no fixed colour — replace `fill` values with `currentColor`.
- [ ] `src/components/brand-logo.tsx` — put the optimised paths into the `WORDMARK` slot; keep the fixed box and the accessible name.
- [ ] `src/components/brand-logo.test.ts` — the with-wordmark case now runs on the real markup; assert no `<text>` element.
- [ ] `e2e/site-frame.spec.ts` — assert `header svg[data-wordmark]` on every built page (review 2026-12-05 F1); the logo-link checks already use the accessible name, so they hold for the SVG.
- [ ] `npm run build && npm run check:brand-budget`; show the owner the product page and `out/404.html` locally.

## Edge cases

| Case | Behaviour |
|---|---|
| Only a PNG is available | trace into vectors, owner confirms the result before commit |
| SVG contains `<text>` | rejected — convert to outlines |
| Wordmark makes fonts + logo exceed 150 KB | simplify paths (svgo) until the budget passes |

## Definition of Done

- [ ] `npm test` passes the BrandLogo tests on the real wordmark
- [ ] `npm run check:brand-budget` passes with the logo counted
- [ ] e2e asserts `header svg[data-wordmark]` on every built page (review 2026-12-05 F1)
- [ ] the business owner confirms the wordmark on the built product page
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` clean
