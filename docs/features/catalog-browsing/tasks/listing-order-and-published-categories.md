---
id: T2
title: "Implement the pure listing order and published-category functions in the content layer"
layer: "domain"
deps: ["T1"]
blocks: ["T4", "T5", "T6"]
acs: ["AC-01", "AC-05", "AC-07", "AC-09", "AC-12"]
files_hint: ["src/lib/content/listing.ts", "src/lib/content/listing.test.ts"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T2 — Implement the pure listing order and published-category functions in the content layer

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T1 — Add dateAdded and the category photo to the content schema, CMS config and demo content · **Blocks:** T4 — Expose localized listings, published categories with their photo, and the home selection, T5 — Extend the git address guard to freeze category addresses at first publication, T6 — Prune unpublished category photos from the build output and cache category photos briefly · **Wave:** 2 (after T1).
- **Lane:** shares `src/lib/content/listing.test.ts, src/lib/content/listing.ts` with T4; shares `src/lib/content/listing.test.ts` with T13 — serialized.

## Why (user story)

> _US-01: Browse the whole catalog from the bio_
>
> **As a** social follower
> **I want** the catalog link from the brand's Instagram bio to show every product, with what I can buy or order first
> **So that** I can see the whole range without scrolling the feed
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

> _US-05: New products come first_
>
> **As a** business owner
> **I want** a product I add to appear near the top of its listings, ordered by a date added that visitors never see
> **So that** followers find new work first without me rearranging anything
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

> _US-07: Prepare products and categories in advance_
>
> **As a** business owner
> **I want** to prepare products and even a whole new category hidden
> **So that** nothing about them shows on the site (no card, tile, count or preview) until I reveal them
>
> — `spec.md §4, US-07, verbatim` · full text: [spec.md](../spec.md)

Fixes one rule for which products come first and which categories exist publicly, as pure functions the pages, the pruning step and the address guard all share.

## Inlined context

> **Listings** are the home page's selection, the catalog page and the category pages. They show only visible products: a hidden product never appears in any listing, tile, preview or navigation, and nothing on the site counts products.
>
> — `spec.md §5, Listing rules «Listings», verbatim` · full text: [spec.md](../spec.md)

> **Order:** available products (in stock and made to order together) come first, then sold-out products. Within each group, the newest date added comes first. A product without a date added goes after the dated ones in its group. Products with the same date, or with none, follow their page addresses in alphabetical order. The order is the same in Ukrainian and English and the same across publications when nothing changed.
>
> — `spec.md §5, Listing rules «Order», verbatim` · full text: [spec.md](../spec.md)

> **Category order:** the owner's category order; categories with the same order follow their addresses alphabetically, in both languages.
>
> — `spec.md §5, Listing rules «Category order», verbatim` · full text: [spec.md](../spec.md)

> **Category page:** the category name, its description when the owner wrote one, and the visible products of that category. A category with no visible product has no page, no tile and no navigation entry until a visible product appears in it; its address stays reserved for it.
>
> — `spec.md §5, Listing rules «Category page», verbatim` · full text: [spec.md](../spec.md)

> - `orderListing(products)` — available (in stock and made to order) before sold out; within a group, newest `dateAdded` first; products without `dateAdded` after dated ones; ties by slug ascending. Locale-independent.
> - `publishedCategories(categories, products)` — a pure function: categories holding ≥ 1 visible product, in owner `order`, ties by slug. It reads no files: `getPublishedCategories(locale)` applies it to the content on disk, and the address guard applies it to the files of each commit it walks (ADR-0003), so both use one rule.
> A category with no visible product is not returned by any public function, so it has no page (`generateStaticParams` never sees it), no tile, no row entry and no preview.
>
> — `adr/0001, Decision outcome, abridged` · full text: [adr/0001-derive-listings-and-published-categories-in-the-content-layer.md](../adr/0001-derive-listings-and-published-categories-in-the-content-layer.md)

> **Listing order** — One `orderListing`: available before sold out, `dateAdded` descending, undated last in its group, ties by address ascending. Dates compare as `YYYY-MM-DD` strings; "today" is `Intl.DateTimeFormat` with `timeZone: 'Europe/Kyiv'`, injectable in tests. Category order: owner `order`, ties by address. Locale-independent
>
> — `sad.md §8, «Listing order», verbatim` · full text: [sad.md](../sad.md)

> **Order stability** — target: Two publications of unchanged content give the same card order on every listing and the same category order in the tiles and rows, in both languages; measured by: Content test in CI
>
> — `spec.md §6, «Order stability», verbatim` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

| Lookup / ordering | Key | Query it serves |
|---|---|---|
| Listing order `orderListing` | (`availability = sold_out` ? 1 : 0) asc, `dateAdded` desc with absent last within its group, `slug` asc | Every listing: catalog page (F1, AC-01), category page (F3, AC-03), home selection (F2, AC-02); a new dated product first (F5, AC-05), an undated one after the dated (AC-07), a product turned sold out moves after the available ones (AC-12). Locale-independent (AC-14) |
| Published categories `publishedCategories` | set of `category` values over visible products, intersected with existing category files | `generateStaticParams` for `/<locale>/catalog/[category]/` (an unpublished address gets no page, AC-09); home tiles and the category row (F2, F1, AC-02); category photo pruning (F7, ADR-0004); the address guard per commit (F8, ADR-0003) |
| Category order | `order` asc, `slug` asc, over published categories | Home tiles and the category row, same order in both (F2, F1; spec §5 Navigation, Category order) |

— `data-model.md §Indexes, abridged` · full text: [data-model.md](../data-model.md)

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

### AC-01 — happy path

> **Given** the catalog holds two products in stock, one made to order and one sold out, each with a different date added
> **When** a social follower opens the catalog page from the link in the brand's bio
> **Then** the follower sees four cards: the three available products first, newest date added first, then the sold-out one; each card shows the main photo, name and availability label, the available ones show their price in hryvnias, the sold-out one shows no price, and tapping a card opens that product's page
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-05 — happy path

> **Given** the owner adds a new available product to the wallets category, and the catalog editor fills in today as its date added
> **When** the change is published
> **Then** the product appears first among the available products of the wallets page and of the catalog page, and first in the home page's selection, and no page shows its date added
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — happy path

> **Given** a visible product without a date added, in a category whose other available products all have one
> **When** the catalog is published
> **Then** the publication completes and the product appears after the dated available products of its listings and before the sold-out ones
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

### AC-09 — authorization

> **Given** the owner keeps a hidden product in the wallets category and a new category, mini bags, whose only products are hidden
> **When** any visitor opens the home, catalog and category pages, sends their links in Instagram, or opens the mini bags category's address directly
> **Then** no card, tile, navigation entry, preview photo or count reveals the hidden product or the mini bags category, and the mini bags address shows the site's "page not found" view with no trace of the category, and none of the mini bags photos is published, because hiding means withholding even the fact that it exists
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

### AC-12 — cross-context

> **Given** an in-stock product shows on the home page's selection, its category page and the catalog page
> **When** the owner changes it to sold out and the change is published
> **Then** the product leaves the home page's selection, moves after the available products of its category page and of the catalog page, and its card there shows «sold out» with no price, matching its product page
>
> — `spec.md §5, AC-12, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Create `orderListing(products)`: group `sold_out` last, `dateAdded` desc with absent last in its group, ties by `slug` asc; never mutate the input — `src/lib/content/listing.ts`
- [ ] Create `publishedCategories(categories, products)`: categories that exist and hold ≥ 1 product with `hidden !== true`, sorted by `order` asc then `slug` asc; reads no files — `src/lib/content/listing.ts`
- [ ] Unit-test each order rule with inline arrays, including AC-07 (undated) and AC-12 (sold out moves after available), and shuffled input giving the same output — `src/lib/content/listing.test.ts`
- [ ] Unit-test `publishedCategories` with a hidden-only category, an empty category and a product naming a missing category — `src/lib/content/listing.test.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Two products with the same `dateAdded` | Ordered by `slug` ascending |
| Two undated products in a group | Both after the dated ones, by `slug` |
| Sold-out product with the newest date | Still after every available product |
| In stock and made to order | One group, ordered together by date |
| Category whose products are all hidden | Not published |
| Visible product naming a category with no file | That slug is not returned (the gate already stops this publication) |
| Same input in a different order, or called twice | Identical output (order stability) |

## Definition of Done

- [ ] unit tests for every order rule and every published-category case pass
- [ ] both functions are pure (no `fs`, no locale argument) and exported for scripts
- [ ] lint + typecheck clean
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
