---
id: T11
title: "Rewrite the home page with the introduction, category tiles, selection and catalog link"
layer: "ui"
deps: ["T9"]
blocks: ["T14", "T15"]
acs: ["AC-02", "AC-13"]
files_hint: ["src/app/[locale]/page.tsx", "src/features/catalog/components/category-tiles.tsx", "src/features/catalog/index.ts", "messages/uk.json", "messages/en.json"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T11 — Rewrite the home page with the introduction, category tiles, selection and catalog link

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T9 — Add the catalog page route with the category row, empty-catalog note and header link · **Blocks:** T14 — Cover the listing pages end to end on the built site, T15 — Prove on the build that hidden items leave no trace and previews use the right photo · **Wave:** 6 (after T9).
- **Lane:** shares `messages/en.json, messages/uk.json, src/features/catalog/index.ts` with T7; shares `messages/en.json, messages/uk.json` with T8; shares `messages/en.json, messages/uk.json, src/features/catalog/index.ts` with T9; shares `messages/en.json, messages/uk.json` with T10 — serialized.

## Why (user story)

> _US-02: Understand the brand from the home page_
>
> **As a** search visitor
> **I want** the home page to tell me what the workshop makes and show its categories and a few available items
> **So that** I understand the brand and where to go next
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

Tells a search visitor what the workshop makes and how buying works, and where to go next.

## Inlined context

> **Home page:** a short introduction to the workshop (handmade leather accessories, name embossing, free gift wrapping, buying through Instagram), a tile for every category that has a visible product in the owner's category order, a selection of up to eight available products in listing order, and a link to the whole catalog. When no product is available, the selection is left out and everything else stays.
>
> — `spec.md §5, Listing rules «Home page», verbatim` · full text: [spec.md](../spec.md)

> **Category photo:** each category may have one photo set by the owner, with an optional photo description of its own, separate from the category's description. The photo's text alternative is, in order: the photo description in the page's language, the Ukrainian photo description, the category name in the page's language, the Ukrainian category name. A category tile and the category's share preview use the photo; without it, they use the main photo of the first product in that category's listing, with that photo's own description. The photos of a category without a visible product are absent from the published site, as hidden products' photos are.
>
> — `spec.md §5, Listing rules «Category photo», verbatim` · full text: [spec.md](../spec.md)

> **Photos / page weight** — Card and tile photos go through next-image-export-optimizer with `sizes` matching the grid; the first row is loaded eagerly (the first card's photo with high fetch priority, the likely LCP element), every other card photo uses `loading="lazy"`; a fixed aspect ratio reserves space, so there is no layout shift. The exact eager count per width is fixed in `screens` / `tasks` and checked by ADR-0005
>
> — `sad.md §8, «Photos / page weight», verbatim` · full text: [sad.md](../sad.md)

> **Risk:** The home page's first view holds the intro, up to five category tiles and the first selection cards; with category photos it may exceed the 500 KB first-view budget on mobile — **Mitigation:** Tiles and cards use small optimizer variants via `sizes`; only the first row is eager (§8); Lighthouse total-byte-weight on `/uk/` fails CI if it is exceeded (QG-3)
>
> — `sad.md §11, home first-view risk, abridged` · full text: [sad.md](../sad.md)

> - [ ] What brand photo do the catalog and home previews use, and what does the home introduction say? Default now: a demo photo and an introduction paraphrasing the Instagram bio.
>
> — `spec.md §8, open question 1, abridged` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes. Reads only: `getPublishedCategories(locale)` with resolved photos, `getHomeSelection(locale)` (T4).

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

### AC-02 — happy path

> **Given** the catalog holds visible products in three of its five categories, and ten of them are available
> **When** a search visitor opens the home page
> **Then** the visitor sees the workshop introduction, three category tiles in the owner's category order, eight available products in listing order, and a link to the whole catalog, and no tile for the two categories without visible products
>
> — `spec.md §5, AC-02, verbatim` · full text: [spec.md](../spec.md)

### AC-13 — happy path

> **Given** every visible product in the catalog is sold out
> **When** a visitor opens the home page
> **Then** the visitor sees the introduction, the category tiles and the link to the whole catalog, with no selection block and no empty space or heading left where it would be
>
> — `spec.md §5, AC-13, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `CategoryTiles`: tile per published category with its resolved photo and alt, links to the category page — `src/features/catalog/components/category-tiles.tsx`
- [ ] Home page: intro (embossing, free gift wrapping, buying through Instagram), tiles, `ProductGrid` of the selection only when non-empty, link to the catalog; keep the existing language alternates; `generateMetadata` via `buildListingMetadata` — `src/app/[locale]/page.tsx`
- [ ] Intro and labels in `messages/uk.json` / `messages/en.json` (paraphrase of the Instagram bio, demo)
- [ ] Render test: all-sold-out catalog → no selection heading or block

## Edge cases

| Case | Behaviour |
|---|---|
| Every visible product sold out | No selection block, no heading or gap; intro, tiles and catalog link stay |
| More than 8 available products | Exactly 8, in listing order |
| Category without own photo | Tile shows its first listed product's main photo |
| English page | Interface English; no international-shipping promise |

## Definition of Done

- [ ] render tests for the selection present / absent pass
- [ ] `/uk/` and `/en/` keep `alternates.languages` incl. `x-default`
- [ ] Lighthouse total-byte-weight on `/uk/` ≤ 500 KB locally (T16 enforces in CI)
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
