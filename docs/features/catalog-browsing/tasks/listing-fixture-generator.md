---
id: T13
title: "Generate the 200-product listing fixture and read the content root from CONTENT_DIR"
layer: "tests"
deps: ["T4"]
blocks: ["T16"]
acs: []
files_hint: ["scripts/generate-listing-fixture.ts", "scripts/generate-listing-fixture.test.ts", "src/lib/content/localize.ts", "src/lib/content/listing.test.ts"]
owner: "developer"
estimate: "M"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T13 — Generate the 200-product listing fixture and read the content root from CONTENT_DIR

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T4 — Expose localized listings, published categories with their photo, and the home selection · **Blocks:** T16 — Add listing pages to Lighthouse, the 200-product budgets job and the freshness check · **Wave:** 4 (after T4).
- **Lane:** shares `src/lib/content/listing.test.ts` with T2; shares `src/lib/content/listing.test.ts` with T4 — serialized.

## Why (user story)

> _US-01: Browse the whole catalog from the bio_
>
> **As a** social follower
> **I want** the catalog link from the brand's Instagram bio to show every product, with what I can buy or order first
> **So that** I can see the whole range without scrolling the feed
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

Lets CI prove the listing budgets and the order stability at the catalog size the spec names.

This task serves spec §6 non-functional requirements rather than a §5 acceptance criterion.

## Inlined context

> - `scripts/generate-listing-fixture.ts` writes the fixture into a temporary folder; `src/lib/content/localize.ts` reads `CONTENT_DIR` (default `content/`).
> - The order-stability content test also runs over the generated fixture.
>
> — `adr/0005, Decision outcome, abridged` · full text: [adr/0005-check-listing-budgets-on-a-generated-200-product-build-in-ci.md](../adr/0005-check-listing-budgets-on-a-generated-200-product-build-in-ci.md)

> **Listing size the budgets must hold at** — target: 200 visible products on the catalog page; measured by: CI run of the two checks above against a generated 200-product fixture
>
> — `spec.md §6, «Listing size the budgets must hold at», verbatim` · full text: [spec.md](../spec.md)

> **Order stability** — target: Two publications of unchanged content give the same card order on every listing and the same category order in the tiles and rows, in both languages; measured by: Content test in CI
>
> — `spec.md §6, «Order stability», verbatim` · full text: [spec.md](../spec.md)

> **Risk:** `CONTENT_DIR` set by mistake in a production build would publish the wrong content — **Mitigation:** Only the `listing-budgets` CI job sets it; the Cloudflare build configuration does not; the publication gate still validates whatever it reads (ADR-0005)
>
> — `sad.md §11, CONTENT_DIR risk, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

> - the ADR-0005 fixture: 200 products across five categories written by `scripts/generate-listing-fixture.ts` into a temporary `CONTENT_DIR`; never committed, written through the current schema shape.
>
> — `data-model.md §Derived outputs, verbatim` · full text: [data-model.md](../data-model.md)

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

No spec §5 acceptance criterion: the measurable targets this task enforces are spec §6 rows.

> **Listing size the budgets must hold at** — target: 200 visible products on the catalog page; measured by: CI run of the two checks above against a generated 200-product fixture
>
> — `spec.md §6, «Listing size the budgets must hold at», verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `CONTENT_DIR` from the environment, default `content/` — `src/lib/content/localize.ts`
- [ ] Generator: 200 visible products across five categories, mixed availability and dates, 200 distinctly named copies of demo photos, written through the current schema shape into a temp root — `scripts/generate-listing-fixture.ts`
- [ ] Test: generated files pass the visible schema — `scripts/generate-listing-fixture.test.ts`
- [ ] Order-stability test: listings twice over demo content and over the fixture, `uk` and `en`, identical — `src/lib/content/listing.test.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| `CONTENT_DIR` unset | Reads `content/` (production unchanged) |
| Photo names | All distinct, so browser caching does not understate weight |

## Definition of Done

- [ ] generator test and order-stability tests pass
- [ ] `CONTENT_DIR=<tmp> npm run build` builds the fixture catalog
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
