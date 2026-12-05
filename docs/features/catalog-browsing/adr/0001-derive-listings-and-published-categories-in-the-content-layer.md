---
status: Accepted
owner: "developer (Architect)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-05"
feature_size: "M"
ticket: "roadmap step 3 — catalog-browsing"
---

# 0001 — Derive listings and published categories in the content layer

- **Status:** Accepted
- **Date:** 2026-12-05
- **Deciders:** developer, during the design walk

## Context

This step adds three listings (home selection, catalog page, category pages), category tiles, a category navigation row, share previews that fall back to "the main photo of the first product in that category's listing", and category pages that exist only while the category holds a visible product (spec §5 Listing rules, AC-09). The same two rules — *which categories are published* and *in what order products are listed* — are needed by the pages, by `generateStaticParams`, by the post-build photo pruning (ADR-0004), by the category address guard (ADR-0003) and later by the sitemap (roadmap step 6). The scripts are plain Node code that cannot import a feature module without breaking the one-way import rule (routes → features → `lib/content`).

## Decision drivers

- Quality goal 1 (Visibility integrity, spec AC-09): a category without a visible product must be absent everywhere at once; one place computing it differently is a leak.
- Spec §6 Order stability: the same order on every listing, in both languages, across publications of unchanged content.
- Architecture convention: only `src/lib/content/` reads `content/**`; imports go one way. Product-page ADR-0002 already puts the visible/hidden split here.

## Considered options

1. **Pure functions in the content layer** — `src/lib/content/` exposes the listing order, the published-category set, the per-category listing, the home selection and the category photo fallback; every page and script calls them.
2. **Rules in the `catalog` feature module** — the content layer returns visible products and all categories as they are; sorting and "which categories show" live in `src/features/catalog/`. The scripts would need their own copy of the published-category rule.

## Decision outcome

**Chosen:** Option 1. It keeps a single source for both rules that pages *and* build scripts can import within the import direction, extends the visibility split product-page ADR-0002 already placed in the content layer, and lets one unit test pin the order for stability.

The content layer gains (names indicative, fixed by `tasks`):

- `orderListing(products)` — available (in stock and made to order) before sold out; within a group, newest `dateAdded` first; products without `dateAdded` after dated ones; ties by slug ascending. Locale-independent.
- `publishedCategories(categories, products)` — a pure function: categories holding ≥ 1 visible product, in owner `order`, ties by slug. It reads no files: `getPublishedCategories(locale)` applies it to the content on disk, and the address guard applies it to the files of each commit it walks (ADR-0003), so both use one rule.
- `getListing(locale, categorySlug?)`, `getHomeSelection(locale)` (first 8 available products of the catalog listing), and the resolved category tile/preview photo (category photo, else main photo of the first product in its listing).

A category with no visible product is not returned by any public function, so it has no page (`generateStaticParams` never sees it), no tile, no row entry and no preview.

## Consequences

**Positive**
- Hiding the last visible product of a category removes the category from every surface in one place.
- Build scripts (photo pruning, address guard) and pages share the exact same published-category set.
- The order is a pure function with a focused unit test, including the 200-product fixture.

**Negative**
- The content layer grows from a reader into a small domain module; its tests grow accordingly.
- Every listing re-reads and re-sorts the content per page render at build time (negligible at hundreds of items; memoize if build time grows).

**Neutral**
- Moving the rules into a feature module later is a refactor of imports, not of data.

## Links

- Spec: [[../spec.md]] §5 Listing rules, AC-01–AC-03, AC-05, AC-07, AC-09, AC-12–AC-14, §6
- SAD: [[../sad.md]] §4 A
- Related ADR: [[0003-use-the-category-file-name-as-the-frozen-address-and-extend-the-git-address-guard]], [[0004-store-category-photos-in-their-own-folder-and-prune-unpublished-ones-after-the-build]]; product-page ADR-0002
