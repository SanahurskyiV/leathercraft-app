---
id: T4
title: "Run the publication gate before every build and write reasons to the CI job summary"
layer: "app"
deps: ["T2", "T3"]
blocks: ["T10"]
acs: ["AC-03", "AC-04", "AC-08", "AC-09", "AC-11", "AC-14"]
files_hint: ["scripts/validate-content.ts", "scripts/validate-content.test.ts", "package.json"]
owner: "developer"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T4 — Run the publication gate before every build and write reasons to the CI job summary

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T2 — Turn publication-rule violations into plain-Ukrainian reasons per product and field, T3 — Guard page addresses against reuse and renames using git history · **Blocks:** T10 — Extend CI with full-history checkout, the publication gate and Lighthouse budgets · **Wave:** 3 (after T2, T3).
- **Lane:** shares `package.json` with T10 — serialized.

## Why (user story)

> _US-08: Know when a product can't be published_
>
> **As a** business owner
> **I want** to be told, in plain words, when something about a product stops it from being published
> **So that** a mistake doesn't silently keep the site out of date
>
> — `spec.md §4, US-08, verbatim` · full text: [spec.md](../spec.md)

This task makes a broken visible product stop the publication on Cloudflare and in CI, with the reasons where the owner's failure email points.

## Inlined context

> **B — Content validation is the publication gate, and its failure reaches the owner by email.** One validation step runs in both the Cloudflare build and the GitHub CI check. It applies the publication rules from spec §5, and any violation fails the build, so Cloudflare keeps the previous deployment live. The validator writes each reason in plain Ukrainian, naming the product and the field, into the CI job summary. GitHub emails the account that made the failing change, with a link to that summary.
>
> — `sad.md §4, strategic choice B, abridged` · full text: [sad.md](../sad.md)

> G->>G: key the run by commit id, a re-run of the same commit gives the same verdict
> alt every visible product passes and no address conflict
>     G-->>C: pass, rendering continues (flow 3)
> Note over C,G: retry: none automatic, the next save starts a fresh run for its own commit
> alt the run failed
>     C->>C: keep the previous deployment live
>     C->>X: write the reasons to the job summary
>
> — `sad.md §6, Flow 5, abridged` · full text: [sad.md](../sad.md)

> scripts/validate-content.ts — the publication gate: runs validate.ts and check-addresses.ts before the build (Cloudflare and CI); fails it; writes the CI job summary
>
> — `sad.md §5, scripts/validate-content.ts, verbatim` · full text: [sad.md](../sad.md)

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

### AC-04 — domain invariant

> **Given** the catalog contains a visible product with no photos
> **When** the catalog is published
> **Then** the publication is stopped, the live site stays on the previous complete version, and the reason says that the product needs at least one photo before it can appear on the site, ready to be shown to the business owner (how it reaches the owner is §8)
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

### AC-08 — domain invariant

> **Given** the catalog contains a visible product marked made to order without a lead time
> **When** the catalog is published
> **Then** the publication is stopped, the live site stays on the previous complete version, and the reason says that a made-to-order product must state how many days it takes, ready to be shown to the business owner (how it reaches the owner is §8)
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

### AC-09 — cross-context

> **Given** a visible product points to a category that no longer exists in the catalog
> **When** the catalog is published
> **Then** the publication is stopped, the live site stays on the previous complete version, and the reason names the product that points to a missing category, ready to be shown to the business owner (how it reaches the owner is §8)
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

### AC-11 — domain invariant

> **Given** a published product
> **When** the business owner changes its name or price and the change is published
> **Then** the product keeps the same page address, so existing shared links and search results still open it, and the page's title and description name the product and the brand in the page's language
>
> — `spec.md §5, AC-11, verbatim` · full text: [spec.md](../spec.md)

### AC-14 — domain invariant

> **Given** the business owner keeps a hidden product with no price and no photos while preparing it
> **When** any other change is published
> **Then** the publication completes and the hidden product stays off the site; once the owner tries to make it visible while it still has no price or photos, the publication is stopped as in AC-03 and AC-04
>
> — `spec.md §5, AC-14, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Gate entry point: run `validateCatalog()` (T2) and the address guard (T3), print reasons, exit non-zero on any — `scripts/validate-content.ts`
- [ ] When `GITHUB_STEP_SUMMARY` is set, append a Ukrainian markdown list «товар — поле — причина» — `scripts/validate-content.ts`
- [ ] Run the gate before `next build` so Cloudflare runs it too (e.g. `"prebuild"` or a `build` prefix) — `package.json`
- [ ] Test: gate on a broken fixture set exits non-zero and writes the expected summary lines — `scripts/validate-content.test.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Valid catalog with a hidden incomplete draft | exit 0, build continues (AC-14) |
| Any rule or address reason | exit ≠ 0, Cloudflare keeps the previous deployment |
| Not in GitHub Actions (no `GITHUB_STEP_SUMMARY`) | reasons go to stdout only |
| Same commit re-run | same verdict (deterministic) |

## Definition of Done

- [ ] test asserts non-zero exit + expected summary lines on the broken fixture set, and exit 0 on the demo content
- [ ] `npm run build` runs the gate first and fails when a demo product is broken by hand
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
