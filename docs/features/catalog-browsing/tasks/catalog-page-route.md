---
id: T9
title: "Add the catalog page route with the category row, empty-catalog note and header link"
layer: "ui"
deps: ["T4", "T7", "T8"]
blocks: ["T10", "T11", "T12"]
acs: ["AC-01", "AC-14"]
files_hint: ["src/app/[locale]/catalog/page.tsx", "src/features/catalog/components/category-row.tsx", "src/features/catalog/components/empty-catalog-note.tsx", "src/features/catalog/index.ts", "src/components/site-header.tsx", "src/app/[locale]/layout.tsx", "src/app/not-found.tsx", "src/lib/site.ts", "messages/uk.json", "messages/en.json"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T9 — Add the catalog page route with the category row, empty-catalog note and header link

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T4 — Expose localized listings, published categories with their photo, and the home selection, T7 — Build the product card and the listing grid with first-row eager photos, T8 — Build the listing share-preview metadata and add the fixed brand photo · **Blocks:** T10 — Add the category page route generated only for published categories, T11 — Rewrite the home page with the introduction, category tiles, selection and catalog link, T12 — Turn the product page's category name into a link to its category page · **Wave:** 5 (after T4, T7, T8).
- **Lane:** shares `messages/en.json, messages/uk.json, src/features/catalog/index.ts` with T7; shares `messages/en.json, messages/uk.json` with T8; shares `messages/en.json, messages/uk.json` with T10; shares `messages/en.json, messages/uk.json, src/features/catalog/index.ts` with T11 — serialized.

## Why (user story)

> _US-01: Browse the whole catalog from the bio_
>
> **As a** social follower
> **I want** the catalog link from the brand's Instagram bio to show every product, with what I can buy or order first
> **So that** I can see the whole range without scrolling the feed
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

Gives the bio a link that shows every visible product, with what can be bought first.

## Inlined context

> **Catalog page:** every visible product on one page, with no paging, filters or sorting for the visitor. If no product is visible at all, the page shows a short note that new items are coming and a link to the brand's Instagram profile instead of an empty list.
>
> — `spec.md §5, Listing rules «Catalog page», verbatim` · full text: [spec.md](../spec.md)

> **Navigation:** the site header links to the catalog page. The catalog page and every category page show a row of links to the categories above the cards, with the current category marked; the row holds the same categories in the same order as the home page's tiles. The product page's category name becomes a link to that category's page. These tiles and rows are the only category navigation.
>
> — `spec.md §5, Listing rules «Navigation», verbatim` · full text: [spec.md](../spec.md)

> **Language:** every listing exists in Ukrainian and English. On English pages the interface is English, and any empty English field (product name, category name or description) shows the Ukrainian text instead.
>
> — `spec.md §5, Listing rules «Language», verbatim` · full text: [spec.md](../spec.md)

> Routes: `src/app/[locale]/catalog/page.tsx` and `src/app/[locale]/catalog/[category]/page.tsx` (`generateStaticParams` = locales × published categories, `dynamicParams = false`). An unpublished category address is simply not generated, so the static host serves the site's page-not-found view (spec AC-09).
>
> — `adr/0002, Decision outcome, abridged` · full text: [adr/0002-serve-the-catalog-and-categories-under-a-catalog-segment.md](../adr/0002-serve-the-catalog-and-categories-under-a-catalog-segment.md)

> **Pages:** every page is a static route segment under `src/app/[locale]/`. Each dynamic segment exports `generateStaticParams` (locale × slug) and `dynamicParams = false`, and calls `setRequestLocale(locale)`. No API routes, middleware, server actions or ISR: there is no server runtime.
>
> — `CLAUDE.md §Rules, «Pages», verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

> **i18n:** every user-facing string comes from `messages/{uk,en}.json` or from localized content fields. No hard-coded copy in components. Use `Link` from `@/i18n/navigation`, not `next/link` (the bilingual global 404 is the only exception).
>
> — `CLAUDE.md §Rules, «i18n», verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes. Reads only: `getListing(locale)`, `getPublishedCategories(locale)` (T4).

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

### AC-01 — happy path

> **Given** the catalog holds two products in stock, one made to order and one sold out, each with a different date added
> **When** a social follower opens the catalog page from the link in the brand's bio
> **Then** the follower sees four cards: the three available products first, newest date added first, then the sold-out one; each card shows the main photo, name and availability label, the available ones show their price in hryvnias, the sold-out one shows no price, and tapping a card opens that product's page
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-14 — happy path

> **Given** a visible product and a category with Ukrainian names only, no English ones
> **When** a visitor opens the English catalog and category pages
> **Then** the interface text is English, the product card and the category tile show the Ukrainian names instead of empty text, and the order of the cards is the same as on the Ukrainian pages
>
> — `spec.md §5, AC-14, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `catalogUrl(locale)`, `categoryUrl(locale, slug)` — `src/lib/site.ts`
- [ ] `CategoryRow` (links to every published category, current one marked with `aria-current`) and `EmptyCatalogNote` (note + Instagram profile link) — `src/features/catalog/components/`
- [ ] Catalog route: `setRequestLocale`, heading, `CategoryRow`, `ProductGrid` or `EmptyCatalogNote`; `generateMetadata` via `buildListingMetadata` — `src/app/[locale]/catalog/page.tsx`
- [ ] Header link to the catalog page in both locales and on the global 404 (plain `<a>` there) — `src/components/site-header.tsx`, `src/app/[locale]/layout.tsx`, `src/app/not-found.tsx`
- [ ] Strings in `messages/uk.json` / `messages/en.json`

## Edge cases

| Case | Behaviour |
|---|---|
| No visible product at all | Note that new items are coming + Instagram link, no empty grid |
| English catalog, Ukrainian-only names | Interface English, names Ukrainian, same order as `/uk/catalog/` |
| Header on the bilingual global 404 | Catalog link still present (plain link) |
| Category row | Same categories and order as the home tiles |

## Definition of Done

- [ ] `npm run build` emits `out/uk/catalog/index.html` and `out/en/catalog/index.html`
- [ ] a render test shows the empty-catalog note when no product is visible
- [ ] header link present on every page incl. 404; site-frame tests updated and green
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
