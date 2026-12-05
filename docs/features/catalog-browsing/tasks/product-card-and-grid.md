---
id: T7
title: "Build the product card and the listing grid with first-row eager photos"
layer: "ui"
deps: []
blocks: ["T9"]
acs: ["AC-01", "AC-12", "AC-14"]
files_hint: ["src/features/catalog/components/product-card.tsx", "src/features/catalog/components/product-grid.tsx", "src/features/catalog/index.ts", "messages/uk.json", "messages/en.json"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T7 — Build the product card and the listing grid with first-row eager photos

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** — · **Blocks:** T9 — Add the catalog page route with the category row, empty-catalog note and header link · **Wave:** 1 (no prerequisites).
- **Lane:** shares `messages/en.json, messages/uk.json` with T8; shares `messages/en.json, messages/uk.json, src/features/catalog/index.ts` with T9; shares `messages/en.json, messages/uk.json` with T10; shares `messages/en.json, messages/uk.json, src/features/catalog/index.ts` with T11 — serialized.

## Why (user story)

> _US-01: Browse the whole catalog from the bio_
>
> **As a** social follower
> **I want** the catalog link from the brand's Instagram bio to show every product, with what I can buy or order first
> **So that** I can see the whole range without scrolling the feed
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

Builds the one card every listing shows and the grid that keeps the page light at 200 products.

## Inlined context

> **Product card:** the main photo, the product name, the price in hryvnias, and the availability label (in stock / made to order / sold out). A sold-out card has no price. The whole card opens the product page.
>
> — `spec.md §5, Listing rules «Product card», verbatim` · full text: [spec.md](../spec.md)

> **Listings** are the home page's selection, the catalog page and the category pages. They show only visible products: a hidden product never appears in any listing, tile, preview or navigation, and nothing on the site counts products.
>
> — `spec.md §5, Listing rules «Listings», verbatim` · full text: [spec.md](../spec.md)

> ```
> ├── components/product-card.tsx              main photo, name, price (none when sold out), availability Badge;
> ├── components/product-grid.tsx              ordered cards of one listing; first row eager, the rest lazy (§8)
> ```
>
> — `sad.md §5, Internal decomposition, abridged` · full text: [sad.md](../sad.md)

> **Photos / page weight** — Card and tile photos go through next-image-export-optimizer with `sizes` matching the grid; the first row is loaded eagerly (the first card's photo with high fetch priority, the likely LCP element), every other card photo uses `loading="lazy"`; a fixed aspect ratio reserves space, so there is no layout shift. The exact eager count per width is fixed in `screens` / `tasks` and checked by ADR-0005
>
> — `sad.md §8, «Photos / page weight», verbatim` · full text: [sad.md](../sad.md)

> **No counts** — No listing, tile, row or preview shows how many products exist
>
> — `sad.md §8, «No counts», verbatim` · full text: [sad.md](../sad.md)

> **First-view page weight (HTML, styles, scripts and the photos in the first screen)** — target: ≤ 500 KB on each listing page; photos below the first screen load only as the visitor scrolls; measured by: Lighthouse transfer-size audit in CI
>
> — `spec.md §6, «First-view page weight», verbatim` · full text: [spec.md](../spec.md)

> Reuse the shadcn/ui `Badge` (availability) from `src/components/ui/`, brand tokens in `src/app/globals.css`, `ExportedImage` from next-image-export-optimizer and `Link` from `@/i18n/navigation`; the product page (`src/features/catalog/product-page.tsx`) is the closest precedent for price and availability labels.
>
> — `sad.md §4, Target surface, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes. Reads only: `LocalizedProduct` (`slug`, `title`, `price`, `availability`, `images[0]` with its resolved alt); `dateAdded` is never rendered.

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

### AC-01 — happy path

> **Given** the catalog holds two products in stock, one made to order and one sold out, each with a different date added
> **When** a social follower opens the catalog page from the link in the brand's bio
> **Then** the follower sees four cards: the three available products first, newest date added first, then the sold-out one; each card shows the main photo, name and availability label, the available ones show their price in hryvnias, the sold-out one shows no price, and tapping a card opens that product's page
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-12 — cross-context

> **Given** an in-stock product shows on the home page's selection, its category page and the catalog page
> **When** the owner changes it to sold out and the change is published
> **Then** the product leaves the home page's selection, moves after the available products of its category page and of the catalog page, and its card there shows «sold out» with no price, matching its product page
>
> — `spec.md §5, AC-12, verbatim` · full text: [spec.md](../spec.md)

### AC-14 — happy path

> **Given** a visible product and a category with Ukrainian names only, no English ones
> **When** a visitor opens the English catalog and category pages
> **Then** the interface text is English, the product card and the category tile show the Ukrainian names instead of empty text, and the order of the cards is the same as on the Ukrainian pages
>
> — `spec.md §5, AC-14, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `ProductCard`: main photo with fixed aspect ratio, name, price in hryvnias (none when sold out), availability `Badge`; the whole card is one `Link` to `/products/<slug>/` — `src/features/catalog/components/product-card.tsx`
- [ ] `ProductGrid`: renders ordered cards; the first row eager (first photo with high fetch priority), every other photo `loading="lazy"`, `sizes` matching the grid — `src/features/catalog/components/product-grid.tsx`
- [ ] Export both from `src/features/catalog/index.ts`
- [ ] Reuse the existing price / availability strings; add any missing card strings to `messages/uk.json` and `messages/en.json`
- [ ] Component tests (render to static markup): sold-out card has no price; card links to the product page; lazy after the first row; no number of products rendered

## Edge cases

| Case | Behaviour |
|---|---|
| Sold-out product | Card shows «sold out», no price |
| English page, empty `title.en` | Card shows the Ukrainian name (already resolved by the content layer) |
| Card photo without its own alt | Alt = product name (existing fallback) |
| Portrait or landscape photo | Same card frame, no layout shift |
| Any listing | No count of products anywhere |

## Definition of Done

- [ ] component tests for card states and lazy loading pass
- [ ] card markup contains no date and no product count
- [ ] lint + typecheck clean
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
