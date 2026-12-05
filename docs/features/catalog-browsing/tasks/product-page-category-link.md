---
id: T12
title: "Turn the product page's category name into a link to its category page"
layer: "ui"
deps: ["T9"]
blocks: ["T14"]
acs: ["AC-08"]
files_hint: ["src/features/catalog/product-page.tsx", "src/app/[locale]/products/[slug]/page.tsx", "e2e/product-page.spec.ts"]
owner: "developer"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T12 — Turn the product page's category name into a link to its category page

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T9 — Add the catalog page route with the category row, empty-catalog note and header link · **Blocks:** T14 — Cover the listing pages end to end on the built site · **Wave:** 6 (after T9).
- **Lane:** own lane.

## Why (user story)

> _US-06: Go from a product to its category_
>
> **As a** visitor
> **I want** the product page to link to its category
> **So that** I can see similar items without going back to the start
>
> — `spec.md §4, US-06, verbatim` · full text: [spec.md](../spec.md)

Lets a visitor go from one product to similar items in one tap.

## Inlined context

> **Navigation:** the site header links to the catalog page. The catalog page and every category page show a row of links to the categories above the cards, with the current category marked; the row holds the same categories in the same order as the home page's tiles. The product page's category name becomes a link to that category's page. These tiles and rows are the only category navigation.
>
> — `spec.md §5, Listing rules «Navigation», verbatim` · full text: [spec.md](../spec.md)

> ```
> └── product-page.tsx                         changed: the category name becomes a Link to its category page (US-06)
> ```
>
> — `sad.md §5, Internal decomposition, abridged` · full text: [sad.md](../sad.md)

> B->>D: reads the product and its category
> D-->>B: category address and name in each locale
> B->>P: renders the category name on the product page as a link to the category page in the same locale
>
> — `sad.md §6, F6, steps 1–3, verbatim` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes. Reads only: the product's `category` slug and the category `title`.

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

### AC-08 — happy path

> **Given** a published product in the wallets category
> **When** a visitor on its product page chooses the category name
> **Then** the wallets category page opens, in the same language as the product page
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Pass the category slug alongside `categoryTitle` — `src/app/[locale]/products/[slug]/page.tsx`
- [ ] Render the name as `Link` to `/catalog/<slug>/` (keep `data-testid="category"`) — `src/features/catalog/product-page.tsx`
- [ ] Assert the link target in both locales — `e2e/product-page.spec.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Product page in English | Opens the English category page |
| Visible product | Its category is always published (it holds this product), so the link never 404s |

## Definition of Done

- [ ] e2e: the category link on a product page opens `/<same locale>/catalog/<category>/`
- [ ] existing product-page e2e stays green
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
