---
id: T15
title: "Prove on the build that hidden items leave no trace and previews use the right photo"
layer: "tests"
deps: ["T6", "T10", "T11"]
blocks: ["T16"]
acs: ["AC-04", "AC-09"]
files_hint: ["e2e/visibility.spec.ts"]
owner: "developer"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T15 — Prove on the build that hidden items leave no trace and previews use the right photo

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T6 — Prune unpublished category photos from the build output and cache category photos briefly, T10 — Add the category page route generated only for published categories, T11 — Rewrite the home page with the introduction, category tiles, selection and catalog link · **Blocks:** T16 — Add listing pages to Lighthouse, the 200-product budgets job and the freshness check · **Wave:** 7 (after T6, T10, T11).
- **Lane:** own lane.

## Why (user story)

> _US-04: Share a listing with a preview_
>
> **As a** social follower
> **I want** a catalog or category link sent in Instagram to show a preview with its name and a photo
> **So that** I know what I'm opening
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

> _US-07: Prepare products and categories in advance_
>
> **As a** business owner
> **I want** to prepare products and even a whole new category hidden
> **So that** nothing about them shows on the site (no card, tile, count or preview) until I reveal them
>
> — `spec.md §4, US-07, verbatim` · full text: [spec.md](../spec.md)

Checks the two promises a unit test cannot: nothing about a hidden item reaches `out/`, and each listing's preview photo is the one the spec names.

## Inlined context

> **QG-1. Visibility integrity**
> - **When:** the catalog holds a hidden product in a published category and a category whose only products are hidden (spec AC-09), and a publication runs.
> - **Then:** no card, tile, category-row entry, share-preview photo or count reveals the hidden product or the empty category; the empty category's address serves the page-not-found view with no trace of it; none of its photos, nor the hidden product's photos, is present in the published output.
> - **How verify:** unit tests over the content-layer functions (published categories, listings, home selection, photo fallback) with hidden fixtures; a build test that scans `out/` for the hidden product's address and photo names and the empty category's address, name and photo names and finds none; an e2e test that opens the empty category's address in both languages and gets the page-not-found view; a test that no listing renders a number of products.
>
> — `sad.md §10, QG-1, verbatim` · full text: [sad.md](../sad.md)

> **Share preview:** every listing page has a title of the form «<page name> — Pundyk Leathercraft», a description, and a photo. A category page's description is the category's own description, or a fixed interface text when the owner wrote none; the catalog and home pages use fixed interface texts. The catalog and home pages use one fixed brand photo; a category page uses its category photo as above.
>
> — `spec.md §5, Listing rules «Share preview», verbatim` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes. Reads only: the demo content via the built output.

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

### AC-04 — happy path

> **Given** the owner gave the wallets category its own photo, and the card holders category has none
> **When** a social follower sends the links to both category pages and to the catalog page in Instagram Direct
> **Then** the wallets preview shows the category name with the brand and the category photo, the card holders preview shows the main photo of the first product in that category's listing, and the catalog preview shows the brand photo
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

### AC-09 — authorization

> **Given** the owner keeps a hidden product in the wallets category and a new category, mini bags, whose only products are hidden
> **When** any visitor opens the home, catalog and category pages, sends their links in Instagram, or opens the mini bags category's address directly
> **Then** no card, tile, navigation entry, preview photo or count reveals the hidden product or the mini bags category, and the mini bags address shows the site's "page not found" view with no trace of the category, and none of the mini bags photos is published, because hiding means withholding even the fact that it exists
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Scan `out/` for the hidden products' addresses and photo names and for `mini-bags` (address, names, photo) — none found — `e2e/visibility.spec.ts`
- [ ] `/uk/catalog/mini-bags/` and `/en/...` give the page-not-found view
- [ ] `og:image`: wallets → its category photo; card-holders → its first product's main photo; catalog and home → brand photo
- [ ] No listing renders a number of products

## Edge cases

| Case | Behaviour |
|---|---|
| Hidden passport cover in `wallets` | No card, no photo in `out/` |
| `mini-bags` category | No page, tile, row entry, photo or name in `out/` |

## Definition of Done

- [ ] `npm run test:e2e` passes with the new spec
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
