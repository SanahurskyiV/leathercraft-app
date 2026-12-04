---
id: T11
title: "Poll the live product page after deploy and record commit-to-live latency"
layer: "wiring"
deps: ["T9"]
blocks: []
acs: ["AC-10"]
files_hint: ["scripts/check-freshness.ts", "scripts/check-freshness.test.ts", ".github/workflows/ci.yml"]
owner: "developer"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T11 — Poll the live product page after deploy and record commit-to-live latency

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T9 — Revalidate HTML on every request and stamp each page with the build's commit id · **Blocks:** — · **Wave:** 2 (after T9).
- **Lane:** shares `.github/workflows/ci.yml` with T10 — serialized.

## Why (user story)

> _US-03: Open a shared link and trust the state_
>
> **As a** social follower
> **I want** a product link shared in Instagram to open that product with its current availability
> **So that** I know whether it's ready, made to order or gone before I write
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

This task measures how long a saved change takes to reach a fresh open of the page.

## Inlined context

> loop until the commit id matches or 15 min pass
>     K->>S: request the product page with caching bypassed
>     S-->>K: page
> end
> alt the commit id matches
>     K->>K: record the commit-to-live latency
> else 15 min pass without a match
>     K->>K: fail the CI check with the measured delay (dead-letter)
>
> — `sad.md §6, Flow 6, freshness branch, abridged` · full text: [sad.md](../sad.md)

> The CI freshness check gives up at 15 minutes (§7). That is above the 10-minute target in AC-10, so a 10–15-minute delay is recorded but does not fail CI (flow 6).
>
> — `sad.md §6, Notes for later stages, verbatim` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface. (This feature has no HTTP API: every page is prebuilt static HTML, repo ADR-0001.)

## Acceptance criteria

### AC-10 — happy path

> **Given** a social follower has a shared link to a product that the business owner has just changed from in stock to sold out
> **When** the follower opens the link 10 minutes or more after the owner saved that change, including from inside Instagram
> **Then** the follower sees the product as sold out, not the old state
>
> — `spec.md §5, AC-10, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Script: poll `SITE_URL/uk/products/<demo>/` with `Cache-Control: no-cache` and a cache-busting query, parse the commit meta (T9), stop on match or after 15 min — `scripts/check-freshness.ts`
- [ ] Write the latency to stdout and `GITHUB_STEP_SUMMARY` — `scripts/check-freshness.ts`
- [ ] Last CI step, only on pushes to `main` — `.github/workflows/ci.yml`
- [ ] Unit test with a stubbed `fetch` — `scripts/check-freshness.test.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Match after 12 min | recorded as over target, CI not failed |
| No match in 15 min | CI fails with the measured delay |
| Pull request / non-main push | step skipped |
| Site not deployed yet (before roadmap step 8) | step disabled by a repository variable (e.g. `FRESHNESS_CHECK=on`), so CI stays green until the live preview exists |

## Definition of Done

- [ ] unit test covers match, over-target match and timeout; the CI step runs on main only
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
