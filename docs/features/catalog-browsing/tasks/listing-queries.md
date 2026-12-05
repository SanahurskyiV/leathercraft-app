---
id: T4
title: "Expose localized listings, published categories with their photo, and the home selection"
layer: "app"
deps: ["T2"]
blocks: ["T8", "T9", "T13"]
acs: ["AC-02", "AC-03", "AC-04", "AC-13", "AC-14"]
files_hint: ["src/lib/content/listing.ts", "src/lib/content/listing.test.ts", "src/lib/content/index.ts"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T4 — Expose localized listings, published categories with their photo, and the home selection

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T2 — Implement the pure listing order and published-category functions in the content layer · **Blocks:** T8 — Build the listing share-preview metadata and add the fixed brand photo, T9 — Add the catalog page route with the category row, empty-catalog note and header link, T13 — Generate the 200-product listing fixture and read the content root from CONTENT_DIR · **Wave:** 3 (after T2).
- **Lane:** shares `src/lib/content/listing.test.ts, src/lib/content/listing.ts` with T2; shares `src/lib/content/listing.test.ts` with T13 — serialized.

## Why (user story)

> _US-02: Understand the brand from the home page_
>
> **As a** search visitor
> **I want** the home page to tell me what the workshop makes and show its categories and a few available items
> **So that** I understand the brand and where to go next
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

> _US-03: Browse one category_
>
> **As a** visitor
> **I want** a page for each category with only its products
> **So that** I can look at, say, all wallets at once
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

> _US-04: Share a listing with a preview_
>
> **As a** social follower
> **I want** a catalog or category link sent in Instagram to show a preview with its name and a photo
> **So that** I know what I'm opening
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

Gives the pages one call each for what they list, already localized, with the category photo and its text alternative resolved.

## Inlined context

> **Home page:** a short introduction to the workshop (handmade leather accessories, name embossing, free gift wrapping, buying through Instagram), a tile for every category that has a visible product in the owner's category order, a selection of up to eight available products in listing order, and a link to the whole catalog. When no product is available, the selection is left out and everything else stays.
>
> — `spec.md §5, Listing rules «Home page», verbatim` · full text: [spec.md](../spec.md)

> **Category page:** the category name, its description when the owner wrote one, and the visible products of that category. A category with no visible product has no page, no tile and no navigation entry until a visible product appears in it; its address stays reserved for it.
>
> — `spec.md §5, Listing rules «Category page», verbatim` · full text: [spec.md](../spec.md)

> **Category photo:** each category may have one photo set by the owner, with an optional photo description of its own, separate from the category's description. The photo's text alternative is, in order: the photo description in the page's language, the Ukrainian photo description, the category name in the page's language, the Ukrainian category name. A category tile and the category's share preview use the photo; without it, they use the main photo of the first product in that category's listing, with that photo's own description. The photos of a category without a visible product are absent from the published site, as hidden products' photos are.
>
> — `spec.md §5, Listing rules «Category photo», verbatim` · full text: [spec.md](../spec.md)

> **Language:** every listing exists in Ukrainian and English. On English pages the interface is English, and any empty English field (product name, category name or description) shows the Ukrainian text instead.
>
> — `spec.md §5, Listing rules «Language», verbatim` · full text: [spec.md](../spec.md)

> - `getListing(locale, categorySlug?)`, `getHomeSelection(locale)` (first 8 available products of the catalog listing), and the resolved category tile/preview photo (category photo, else main photo of the first product in its listing).
>
> — `adr/0001, Decision outcome, abridged` · full text: [adr/0001-derive-listings-and-published-categories-in-the-content-layer.md](../adr/0001-derive-listings-and-published-categories-in-the-content-layer.md)

> **Content access** — Only `src/lib/content/` reads `content/**`. Listings, the published-category set, the home selection and the category photo fallback come from its functions; public functions never return hidden products or categories without a visible product
>
> — `sad.md §8, «Content access», verbatim` · full text: [sad.md](../sad.md)

> **Accessibility / alt text** — Card photos use the product photo's alt fallback (photo description → product name). Category photo alt: photo description in the page's language → Ukrainian photo description → category name in the page's language → Ukrainian category name. Without a category photo, the tile and preview use the first listed product's main photo with its own alt
>
> — `sad.md §8, «Accessibility / alt text», verbatim` · full text: [sad.md](../sad.md)

> **Content access:** only `src/lib/content/` reads `content/**`. Everything else calls its functions (`getProducts(locale)`, `getProductBySlug(slug, locale)`, `getCategories(locale)`), never `fs`.
>
> — `CLAUDE.md §Rules, «Content access», verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

| Key | Type | Constraint | Notes |
|---|---|---|---|
| `src` | string | required, starts with `/images/categories/` | File under `public/images/categories/`. A path outside that folder stops the publication with a reason naming the category (SAD §8 Validation). After the build, a photo not used by a published category is deleted from `out/images/categories/` together with its optimizer variants (ADR-0004, AC-09) |
| `alt` | Localized | optional; blank `uk` = absent (the existing `optionalLocalized`) | The **photo description**, separate from the category `description` (spec §5 Category photo). Text alternative chain, resolved only in the content layer: `alt` in the page's locale → `alt.uk` → `title` in the page's locale → `title.uk`. The `en` → `uk` steps come from `resolveLocalized`; the step to `title` is the content layer's own |

— `data-model.md §Entities, category_photo, abridged` · full text: [data-model.md](../data-model.md)

| Lookup / ordering | Key | Query it serves |
|---|---|---|
| Visible products by category | `category` over visible products (`hidden !== true`), each group in listing order | Category page content (F3, AC-03); the tile and preview photo fallback = `images[0]` of the group's first product (F4, AC-04) |
| Home selection | the first 8 of the catalog listing with `availability ≠ sold_out` | Home page selection (F2, AC-02); empty → block left out (AC-13) |
| Category by slug | in-memory map of category files | Product page category link (F6, AC-08); category page name, description and photo (F3, F4) |

— `data-model.md §Indexes, abridged` · full text: [data-model.md](../data-model.md)

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

### AC-02 — happy path

> **Given** the catalog holds visible products in three of its five categories, and ten of them are available
> **When** a search visitor opens the home page
> **Then** the visitor sees the workshop introduction, three category tiles in the owner's category order, eight available products in listing order, and a link to the whole catalog, and no tile for the two categories without visible products
>
> — `spec.md §5, AC-02, verbatim` · full text: [spec.md](../spec.md)

### AC-03 — happy path

> **Given** a category with a description holds three visible products, one of them sold out, and other categories hold more products
> **When** a visitor opens that category's page
> **Then** the visitor sees the category name, its description and exactly those three cards, the two available ones first and the sold-out one last, and no product from another category
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

### AC-04 — happy path

> **Given** the owner gave the wallets category its own photo, and the card holders category has none
> **When** a social follower sends the links to both category pages and to the catalog page in Instagram Direct
> **Then** the wallets preview shows the category name with the brand and the category photo, the card holders preview shows the main photo of the first product in that category's listing, and the catalog preview shows the brand photo
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

### AC-13 — happy path

> **Given** every visible product in the catalog is sold out
> **When** a visitor opens the home page
> **Then** the visitor sees the introduction, the category tiles and the link to the whole catalog, with no selection block and no empty space or heading left where it would be
>
> — `spec.md §5, AC-13, verbatim` · full text: [spec.md](../spec.md)

### AC-14 — happy path

> **Given** a visible product and a category with Ukrainian names only, no English ones
> **When** a visitor opens the English catalog and category pages
> **Then** the interface text is English, the product card and the category tile show the Ukrainian names instead of empty text, and the order of the cards is the same as on the Ukrainian pages
>
> — `spec.md §5, AC-14, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `getListing(locale, categorySlug?)` → `orderListing` over visible products (optionally one category), localized — `src/lib/content/listing.ts`
- [ ] `getPublishedCategories(locale)` → `publishedCategories` over the files on disk, each with `slug`, `title`, `description?` and a resolved `photo { src, alt }` (own photo with the four-step alt chain, else `images[0]` of the first product in its listing with that photo's alt) — `src/lib/content/listing.ts`
- [ ] `getPublishedCategory(slug, locale)` → one of the above or `undefined` — `src/lib/content/listing.ts`
- [ ] `getHomeSelection(locale)` → the first 8 of the catalog listing with `availability !== "sold_out"` — `src/lib/content/listing.ts`
- [ ] Re-export from `src/lib/content/index.ts`; `getCategories` stays for the product page
- [ ] Unit tests with fixtures: tile photo fallback, alt chain steps, ≤ 8 selection, empty selection when all sold out, uk fallback for empty `en` — `src/lib/content/listing.test.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Category with own photo, no `alt` | alt = category name in the page's language, else Ukrainian name |
| Category photo `alt.en` empty on an English page | alt = `alt.uk` |
| Category without photo | photo = main photo of its first listed product, with that photo's alt chain |
| Ten available products | Selection holds the first 8 in listing order |
| Every visible product sold out | Selection is empty (the page leaves the block out, AC-13) |
| Category with only hidden products, or unknown slug | Not returned by any function |
| Empty English name or description | Ukrainian text, via `resolveLocalized` only |

## Definition of Done

- [ ] unit tests for every getter and the photo/alt fallback chain pass in `uk` and `en`
- [ ] no public function returns a hidden product or an unpublished category (test over the demo content)
- [ ] lint + typecheck clean
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
