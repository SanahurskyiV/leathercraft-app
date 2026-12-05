---
id: T17
title: "Record the catalog routes, category photos and fixture in CLAUDE.md and the architecture map"
layer: "docs"
deps: ["T16"]
blocks: []
acs: []
files_hint: ["CLAUDE.md", "docs/architecture-map.md"]
owner: "developer"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T17 — Record the catalog routes, category photos and fixture in CLAUDE.md and the architecture map

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T16 — Add listing pages to Lighthouse, the 200-product budgets job and the freshness check · **Blocks:** — · **Wave:** 9 (after T16).
- **Lane:** own lane.

## Why (user story)

> _US-03: Browse one category_
>
> **As a** visitor
> **I want** a page for each category with only its products
> **So that** I can look at, say, all wallets at once
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

Keeps the repo's source-of-truth docs in step with the new routes and content folders.

This task serves spec §6 non-functional requirements rather than a §5 acceptance criterion.

## Inlined context

> **Risk:** `docs/architecture-map.md` is stale (reflects `a531777`, before the scaffold); design read the code directly — **Mitigation:** Run `/sdd:survey` to refresh the map before the next feature's design
>
> — `sad.md §11, stale map risk, abridged` · full text: [sad.md](../sad.md)

> Source of truth for decisions: docs/architecture-map.md (foundation, conventions) … If this file and the map disagree, the map wins: update this file.
>
> — `CLAUDE.md, header, abridged` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

No spec §5 acceptance criterion: a documentation task. Done is the Definition of Done below.

## Checklist

- [x] Layout table: routes `catalog/` and `catalog/[category]/`; content data row adds `public/images/categories/`, `public/images/brand/` — `CLAUDE.md`
- [x] Datastores: category photos row; where-things-live: listings; mention `CONTENT_DIR` (CI only) — `docs/architecture-map.md`

## Edge cases

| Case | Behaviour |
|---|---|
| CLAUDE.md vs map disagree | The map wins; update CLAUDE.md |

## Definition of Done

- [x] both docs mention the catalog routes, the category photo folder and `CONTENT_DIR`
- [x] `npm run format` clean
- [x] every Hard Rule inlined above still holds
- [x] `npm run lint` + `npm run typecheck` + `npm test` clean
