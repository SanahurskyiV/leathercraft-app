---
id: T16
title: "Add listing pages to Lighthouse, the 200-product budgets job and the freshness check"
layer: "wiring"
deps: ["T13", "T14", "T15"]
blocks: ["T17"]
acs: []
files_hint: ["lighthouserc.json", ".github/workflows/ci.yml", "scripts/ci-workflow.test.ts", "scripts/check-freshness.ts", "scripts/check-freshness.test.ts"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T16 — Add listing pages to Lighthouse, the 200-product budgets job and the freshness check

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T13 — Generate the 200-product listing fixture and read the content root from CONTENT_DIR, T14 — Cover the listing pages end to end on the built site, T15 — Prove on the build that hidden items leave no trace and previews use the right photo · **Blocks:** T17 — Record the catalog routes, category photos and fixture in CLAUDE.md and the architecture map · **Wave:** 8 (after T13, T14, T15).
- **Lane:** own lane.

## Why (user story)

> _US-01: Browse the whole catalog from the bio_
>
> **As a** social follower
> **I want** the catalog link from the brand's Instagram bio to show every product, with what I can buy or order first
> **So that** I can see the whole range without scrolling the feed
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

Keeps the listings fast, accessible and current on every push, at the catalog size the spec names.

This task serves spec §6 non-functional requirements rather than a §5 acceptance criterion.

## Inlined context

> **Page speed: Largest Contentful Paint, mobile, on the home, catalog and one category page** — target: ≤ 2.9 s (the product page's budget, [product-page spec §6](../product-page/spec.md)); measured by: Lighthouse mobile run on the built pages in CI; real-user field data once indexed
>
> — `spec.md §6, «Page speed», verbatim` · full text: [spec.md](../spec.md)

> **First-view page weight (HTML, styles, scripts and the photos in the first screen)** — target: ≤ 500 KB on each listing page; photos below the first screen load only as the visitor scrolls; measured by: Lighthouse transfer-size audit in CI
>
> — `spec.md §6, «First-view page weight», verbatim` · full text: [spec.md](../spec.md)

> **Accessibility** — target: Lighthouse accessibility score ≥ 95; every card photo and category tile has alt text in the page's language; measured by: Lighthouse in CI + content-schema check
>
> — `spec.md §6, «Accessibility», verbatim` · full text: [spec.md](../spec.md)

> **On-page search basics (title, description, stable address, crawlable links to every listed product)** — target: Lighthouse SEO score = 100 on the home, catalog and category pages; measured by: Lighthouse in CI
>
> — `spec.md §6, «On-page search basics», verbatim` · full text: [spec.md](../spec.md)

> **Publication latency (owner change → what every listing shows)** — target: ≤ 5 min median, ≤ 10 min worst, the same as the product page; measured by: The product page's publication check, extended to the catalog page
>
> — `spec.md §6, «Publication latency», verbatim` · full text: [spec.md](../spec.md)

> - A `listing-budgets` CI job, in parallel with the main job, builds with `CONTENT_DIR` set and runs Lighthouse (mobile) on the fixture's catalog page and one category page with the §6 LCP and transfer-size thresholds. It is not part of the publication gate and never runs on Cloudflare.
>
> — `adr/0005, Decision outcome, abridged` · full text: [adr/0005-check-listing-budgets-on-a-generated-200-product-build-in-ci.md](../adr/0005-check-listing-budgets-on-a-generated-200-product-build-in-ci.md)

> **QG-5. Publication latency**
> - **When:** the business owner changes a product (adds one, or marks one sold out) and saves.
> - **Then:** every listing shows the change within "≤ 5 min median, ≤ 10 min worst, the same as the product page" (spec §6).
> - **How verify:** "The product page's publication check, extended to the catalog page": the `freshness` CI job polls the live catalog page with caching bypassed until it serves the pushed commit id and records the latency.
>
> — `sad.md §10, QG-5, verbatim` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

No spec §5 acceptance criterion: the measurable targets this task enforces are spec §6 rows.

> **Listing size the budgets must hold at** — target: 200 visible products on the catalog page; measured by: CI run of the two checks above against a generated 200-product fixture
>
> — `spec.md §6, «Listing size the budgets must hold at», verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Lighthouse URLs `/uk/`, `/uk/catalog/`, `/uk/catalog/wallets/` with LCP ≤ 2.9 s, total-byte-weight ≤ 500 KB, accessibility ≥ 0.95, SEO = 1 — `lighthouserc.json`
- [ ] Parallel `listing-budgets` job: generate fixture, build with `CONTENT_DIR`, Lighthouse on its catalog and one category page (LCP, weight) — `.github/workflows/ci.yml`
- [ ] Workflow test asserts the new job and that only it sets `CONTENT_DIR` — `scripts/ci-workflow.test.ts`
- [ ] Freshness polls the live catalog page as well as the product page — `scripts/check-freshness.ts`, test

## Edge cases

| Case | Behaviour |
|---|---|
| Cloudflare build | Never sets `CONTENT_DIR` |
| Budget exceeded on `/uk/` | CI fails (the home first-view risk) |

## Definition of Done

- [ ] CI green with the new assertions on a branch push
- [ ] workflow and freshness unit tests pass
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
