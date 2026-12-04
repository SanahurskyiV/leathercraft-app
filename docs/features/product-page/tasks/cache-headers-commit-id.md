---
id: T9
title: "Revalidate HTML on every request and stamp each page with the build's commit id"
layer: "wiring"
deps: []
blocks: ["T11", "T12"]
acs: ["AC-10"]
files_hint: ["public/_headers", "src/app/[locale]/layout.tsx", "next.config.ts"]
owner: "developer"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T9 — Revalidate HTML on every request and stamp each page with the build's commit id

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** — · **Blocks:** T11 — Poll the live product page after deploy and record commit-to-live latency, T12 — Cover the product page states, hidden-product 404 and handoff in Playwright e2e · **Wave:** 1 (no dependencies).
- **Lane:** own lane.

## Why (user story)

> _US-03: Open a shared link and trust the state_
>
> **As a** social follower
> **I want** a product link shared in Instagram to open that product with its current availability
> **So that** I know whether it's ready, made to order or gone before I write
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

This task makes a changed availability reach an already shared link and lets CI prove which version is live.

## Inlined context

> **Caching (freshness, quality goal 2):** `public/_headers` sets HTML pages to revalidate on every request (`Cache-Control: public, max-age=0, must-revalidate`). Hashed build assets and optimized images get a one-year immutable lifetime. Every page carries the build's commit id in a meta tag (set in `src/app/[locale]/layout.tsx`), so a check can confirm the live version.
>
> — `sad.md §7, Caching, verbatim` · full text: [sad.md](../sad.md)

> Publication latency (owner change → what a visitor sees) — ≤ 5 min median, ≤ 10 min worst, including copies kept by browsers and Instagram's in-app browser
>
> — `spec.md §6, Publication latency, verbatim` · full text: [spec.md](../spec.md)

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

- [ ] Cache rules: HTML `public, max-age=0, must-revalidate`; `/_next/static/*` and optimized images `public, max-age=31536000, immutable` — `public/_headers`
- [ ] Expose the commit id at build time (`CF_PAGES_COMMIT_SHA` / `GITHUB_SHA`, fallback `git rev-parse HEAD`) — `next.config.ts`
- [ ] Render `<meta name="commit" content="…">` in the locale layout — `src/app/[locale]/layout.tsx`

## Edge cases

| Case | Behaviour |
|---|---|
| Build without git or env commit | meta carries `unknown`, build does not fail |
| In-app browser ignores revalidation | out of scope here; fallback is a version query on shared links (sad §11) |

## Definition of Done

- [ ] `out/_headers` contains the rules; a test or e2e asserts the HTML rule and the commit meta tag on a built page
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
