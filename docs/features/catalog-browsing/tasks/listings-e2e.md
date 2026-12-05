---
id: T14
title: "Cover the listing pages end to end on the built site"
layer: "tests"
deps: ["T10", "T11", "T12"]
blocks: ["T16"]
acs: ["AC-01", "AC-02", "AC-03", "AC-08", "AC-14"]
files_hint: ["e2e/listings.spec.ts"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T14 — Cover the listing pages end to end on the built site

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T10 — Add the category page route generated only for published categories, T11 — Rewrite the home page with the introduction, category tiles, selection and catalog link, T12 — Turn the product page's category name into a link to its category page · **Blocks:** T16 — Add listing pages to Lighthouse, the 200-product budgets job and the freshness check · **Wave:** 7 (after T10, T11, T12).
- **Lane:** own lane.

## Why (user story)

> _US-01: Browse the whole catalog from the bio_
>
> **As a** social follower
> **I want** the catalog link from the brand's Instagram bio to show every product, with what I can buy or order first
> **So that** I can see the whole range without scrolling the feed
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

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

> _US-06: Go from a product to its category_
>
> **As a** visitor
> **I want** the product page to link to its category
> **So that** I can see similar items without going back to the start
>
> — `spec.md §4, US-06, verbatim` · full text: [spec.md](../spec.md)

Proves on the built `out/` that every listing shows the right cards in the right order and reaches every product.

## Inlined context

> **QG-6. Accessible and searchable listings**
> - **When:** any listing is built, in either language.
> - **Then:** "Lighthouse accessibility score ≥ 95; every card photo and category tile has alt text in the page's language", and "Lighthouse SEO score = 100 on the home, catalog and category pages", with a title, a description, a stable address and crawlable links to every listed product (spec §6).
> - **How verify:** Lighthouse in CI on the three listing pages (accessibility and SEO category assertions); a content-schema test plus an e2e check that every card and tile image on the `uk` and `en` listings has non-empty alt text following the §8 fallback chain; an e2e check that every visible product's page address is linked from the catalog page.
>
> — `sad.md §10, QG-6, verbatim` · full text: [sad.md](../sad.md)

> **QG-4. Stable listing order**
> - **When:** the catalog is published twice with unchanged content.
> - **Then:** "Two publications of unchanged content give the same card order on every listing and the same category order in the tiles and rows, in both languages" (spec §6), following the §5 order rules (available first, newest date added first, undated after dated, ties by address).
> - **How verify:** a content test in CI that runs the listing functions twice over the demo content and over the generated 200-product fixture, in `uk` and `en`, and asserts identical sequences; unit tests for each order rule, including AC-07 (undated) and AC-12 (sold out moves after available).
>
> — `sad.md §10, QG-4, verbatim` · full text: [sad.md](../sad.md)

> Demo content: categories `wallets` (own photo), `card-holders` (no photo, no English name), `shoppers` / `glasses-cases` (empty), `mini-bags` (only hidden); products dated so that card holder (made to order) and bifold (in stock) come first, the undated long clutch after them, the sold-out key case last.
>
> — `data-model.md §Schema change plan, Demo content backfill, abridged` · full text: [data-model.md](../data-model.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes. Reads only: the demo content via the built pages.

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

### AC-01 — happy path

> **Given** the catalog holds two products in stock, one made to order and one sold out, each with a different date added
> **When** a social follower opens the catalog page from the link in the brand's bio
> **Then** the follower sees four cards: the three available products first, newest date added first, then the sold-out one; each card shows the main photo, name and availability label, the available ones show their price in hryvnias, the sold-out one shows no price, and tapping a card opens that product's page
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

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

### AC-08 — happy path

> **Given** a published product in the wallets category
> **When** a visitor on its product page chooses the category name
> **Then** the wallets category page opens, in the same language as the product page
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

### AC-14 — happy path

> **Given** a visible product and a category with Ukrainian names only, no English ones
> **When** a visitor opens the English catalog and category pages
> **Then** the interface text is English, the product card and the category tile show the Ukrainian names instead of empty text, and the order of the cards is the same as on the Ukrainian pages
>
> — `spec.md §5, AC-14, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Catalog order and card contents in `uk` and `en`, sold-out card without price — `e2e/listings.spec.ts`
- [ ] Home: intro, tiles in owner order, selection ≤ 8, catalog link
- [ ] Category page `wallets`: name, description, only its cards, current row entry marked
- [ ] Every visible product's address is linked from the catalog page; lazy loading after the first row
- [ ] Product → category link in both locales; `card-holders` shows the Ukrainian name on `/en/`

## Edge cases

| Case | Behaviour |
|---|---|
| English pages | Same card order as Ukrainian |
| Card photos and tiles | Non-empty alt in the page's language |

## Definition of Done

- [ ] `npm run test:e2e` passes with the new spec
- [ ] each AC listed above has at least one assertion
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
