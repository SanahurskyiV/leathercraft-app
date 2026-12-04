---
id: T10
title: "Extend CI with full-history checkout, the publication gate and Lighthouse budgets"
layer: "wiring"
deps: ["T4", "T6"]
blocks: []
acs: ["AC-03", "AC-11"]
files_hint: [".github/workflows/ci.yml", "lighthouserc.json", "package.json"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T10 — Extend CI with full-history checkout, the publication gate and Lighthouse budgets

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T4 — Run the publication gate before every build and write reasons to the CI job summary, T6 — Build the product page route and its server component for every availability state · **Blocks:** — · **Wave:** 4 (after T4, T6).
- **Lane:** shares `package.json` with T4; `.github/workflows/ci.yml` with T11 — serialized.

## Why (user story)

> _US-08: Know when a product can't be published_
>
> **As a** business owner
> **I want** to be told, in plain words, when something about a product stops it from being published
> **So that** a mistake doesn't silently keep the site out of date
>
> — `spec.md §4, US-08, verbatim` · full text: [spec.md](../spec.md)

> _US-01: Decide from the page alone_
>
> **As a** search visitor
> **I want** to see the product's photos, price, availability, materials, dimensions and colours on one page
> **So that** I can decide whether I want it without first asking in Instagram
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

This task makes the CI check fail with the gate's reasons (the owner's failure email) and enforces the page-speed budgets.

## Inlined context

> GitHub Actions runs the CI check (lint, typecheck, tests, publication gate with the address guard, build, e2e, Lighthouse, freshness) on the same push, with a full-history checkout.
>
> — `sad.md §7, Deployment view, abridged` · full text: [sad.md](../sad.md)

> | Page speed — Largest Contentful Paint, mobile | ≤ 2.5 s |
> | First-view page weight (HTML, styles, scripts, first photo) | ≤ 500 KB |
> | Accessibility | Lighthouse accessibility score ≥ 95 |
> | On-page search basics | Lighthouse SEO score = 100 on the product page |
>
> — `spec.md §6, NFR table, abridged` · full text: [spec.md](../spec.md)

> **How verify:** Lighthouse mobile run in CI on a built product page with three photos, failing the check below any threshold.
>
> — `sad.md §10, QG-3, verbatim` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface. (This feature has no HTTP API: every page is prebuilt static HTML, repo ADR-0001.)

## Acceptance criteria

### AC-03 — error

> **Given** the catalog contains a visible product without a Ukrainian name or description, without an availability, or with a price that is not a positive whole number of hryvnias
> **When** the catalog is published
> **Then** the publication is stopped, the public product page keeps showing the last valid version, and the reason names the product and the field that is wrong, ready to be shown to the business owner (how it reaches the owner is §8)
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

### AC-11 — domain invariant

> **Given** a published product
> **When** the business owner changes its name or price and the change is published
> **Then** the product keeps the same page address, so existing shared links and search results still open it, and the page's title and description name the product and the brand in the page's language
>
> — `spec.md §5, AC-11, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `actions/checkout` with `fetch-depth: 0` — `.github/workflows/ci.yml`
- [ ] Gate step before build (writes the job summary) — `.github/workflows/ci.yml`
- [ ] Lighthouse CI on `out/` for `/uk/products/demo-bifold-wallet/` (mobile) with assertions LCP ≤ 2500 ms, total transfer ≤ 500 KB, a11y ≥ 0.95, SEO = 1 — `lighthouserc.json`, `package.json` (dev dep `@lhci/cli`)

## Edge cases

| Case | Behaviour |
|---|---|
| Gate fails | CI fails at the gate step; summary holds the reasons |
| Lighthouse below a threshold | CI fails naming the metric |
| Demo preview is noindex (spec §8) | SEO audit must still reach 100 — if noindex lands first, run Lighthouse with it disabled |

## Definition of Done

- [ ] a CI run on the branch is green; a deliberately broken demo product makes the gate step fail with its reason in the summary
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
