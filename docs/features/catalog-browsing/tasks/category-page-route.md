---
id: T10
title: "Add the category page route generated only for published categories"
layer: "ui"
deps: ["T9"]
blocks: ["T14", "T15"]
acs: ["AC-03", "AC-09", "AC-11"]
files_hint: ["src/app/[locale]/catalog/[category]/page.tsx", "messages/uk.json", "messages/en.json"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T10 — Add the category page route generated only for published categories

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T9 — Add the catalog page route with the category row, empty-catalog note and header link · **Blocks:** T14 — Cover the listing pages end to end on the built site, T15 — Prove on the build that hidden items leave no trace and previews use the right photo · **Wave:** 6 (after T9).
- **Lane:** shares `messages/en.json, messages/uk.json` with T7; shares `messages/en.json, messages/uk.json` with T8; shares `messages/en.json, messages/uk.json` with T9; shares `messages/en.json, messages/uk.json` with T11 — serialized.

## Why (user story)

> _US-03: Browse one category_
>
> **As a** visitor
> **I want** a page for each category with only its products
> **So that** I can look at, say, all wallets at once
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

> _US-07: Prepare products and categories in advance_
>
> **As a** business owner
> **I want** to prepare products and even a whole new category hidden
> **So that** nothing about them shows on the site (no card, tile, count or preview) until I reveal them
>
> — `spec.md §4, US-07, verbatim` · full text: [spec.md](../spec.md)

> _US-08: Keep shared category links working_
>
> **As a** business owner
> **I want** a category's address to stay the same once it is published
> **So that** the links I put in my bio and stories keep working even if I rename the category
>
> — `spec.md §4, US-08, verbatim` · full text: [spec.md](../spec.md)

Gives each category a page at its frozen address that exists only while the category holds a visible product.

## Inlined context

> **Category page:** the category name, its description when the owner wrote one, and the visible products of that category. A category with no visible product has no page, no tile and no navigation entry until a visible product appears in it; its address stays reserved for it.
>
> — `spec.md §5, Listing rules «Category page», verbatim` · full text: [spec.md](../spec.md)

> **Navigation:** the site header links to the catalog page. The catalog page and every category page show a row of links to the categories above the cards, with the current category marked; the row holds the same categories in the same order as the home page's tiles. The product page's category name becomes a link to that category's page. These tiles and rows are the only category navigation.
>
> — `spec.md §5, Listing rules «Navigation», verbatim` · full text: [spec.md](../spec.md)

> Routes: `src/app/[locale]/catalog/page.tsx` and `src/app/[locale]/catalog/[category]/page.tsx` (`generateStaticParams` = locales × published categories, `dynamicParams = false`). An unpublished category address is simply not generated, so the static host serves the site's page-not-found view (spec AC-09).
>
> — `adr/0002, Decision outcome, abridged` · full text: [adr/0002-serve-the-catalog-and-categories-under-a-catalog-segment.md](../adr/0002-serve-the-catalog-and-categories-under-a-catalog-segment.md)

> **Pages:** every page is a static route segment under `src/app/[locale]/`. Each dynamic segment exports `generateStaticParams` (locale × slug) and `dynamicParams = false`, and calls `setRequestLocale(locale)`. No API routes, middleware, server actions or ISR: there is no server runtime.
>
> — `CLAUDE.md §Rules, «Pages», verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

> **SEO metadata** — Every listing sets title «<page name> — Pundyk Leathercraft», a description (category's own or a fixed interface text), canonical and a share preview image (fixed brand photo for home and catalog, category photo or fallback for a category). Language alternates only on the home page, where they already exist; the rest in roadmap step 6 (deviation, §2)
>
> — `sad.md §8, «SEO metadata», verbatim` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes. Reads only: `getPublishedCategories(locale)`, `getPublishedCategory(slug, locale)`, `getListing(locale, slug)` (T4).

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

### AC-03 — happy path

> **Given** a category with a description holds three visible products, one of them sold out, and other categories hold more products
> **When** a visitor opens that category's page
> **Then** the visitor sees the category name, its description and exactly those three cards, the two available ones first and the sold-out one last, and no product from another category
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

### AC-09 — authorization

> **Given** the owner keeps a hidden product in the wallets category and a new category, mini bags, whose only products are hidden
> **When** any visitor opens the home, catalog and category pages, sends their links in Instagram, or opens the mini bags category's address directly
> **Then** no card, tile, navigation entry, preview photo or count reveals the hidden product or the mini bags category, and the mini bags address shows the site's "page not found" view with no trace of the category, and none of the mini bags photos is published, because hiding means withholding even the fact that it exists
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

### AC-11 — domain invariant

> **Given** a published category that a social follower has the link to
> **When** the owner renames the category and the change is published
> **Then** the follower's link still opens the category page, which now shows the new name
>
> — `spec.md §5, AC-11, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `generateStaticParams` = locales × `getPublishedCategories`; `dynamicParams = false`; `notFound()` for an unknown slug — `src/app/[locale]/catalog/[category]/page.tsx`
- [ ] Render the name, the description only when present, `CategoryRow` with this category marked, `ProductGrid` of this category
- [ ] `generateMetadata` via `buildListingMetadata` with the category's description or the fixed text and its resolved photo
- [ ] Strings in `messages/uk.json` / `messages/en.json`

## Edge cases

| Case | Behaviour |
|---|---|
| Category without description | No description element, no empty space |
| Category with only hidden products (demo `mini-bags`) | No page generated → site's page-not-found view |
| Title renamed, address unchanged | Same URL, new name |
| English page, empty `title.en` | Ukrainian name |

## Definition of Done

- [ ] `out/<locale>/catalog/wallets/` and `.../card-holders/` exist; `.../mini-bags/`, `.../shoppers/` and `.../glasses-cases/` do not
- [ ] a render/build test shows only that category's products, available first
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
