---
status: Accepted
owner: "developer (Architect)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-05"
feature_size: "M"
ticket: "roadmap step 3 — catalog-browsing"
---

# 0002 — Serve the catalog and categories under a `catalog` segment

- **Status:** Accepted
- **Date:** 2026-12-05
- **Deciders:** developer, during the design walk

## Context

The catalog page and every category page get a permanent address that the business owner puts in the Instagram bio and stories and sends in Direct, and that search engines index (spec US-01, US-04, US-08). Once shared, an address cannot change: forwarding old addresses is an open question (spec §8) and the default is no forwarding. Product pages already live at `/<locale>/products/<address>/` (product-page ADR-0005). The address segment names are latin and the same in both languages (repo ADR-0004).

## Decision drivers

- Quality goal 2 (Link permanence): the route shape is frozen at the first shared link.
- Category addresses are owner-chosen and frozen (ADR-0003), so they must never collide with a site route the developer adds later.
- `trailingSlash: true` and locale-prefixed URLs (repo ADR-0001, ADR-0004).

## Considered options

1. **`/<locale>/catalog/` and `/<locale>/catalog/<category>/`** — categories nested under the catalog.
2. **`/<locale>/catalog/` and `/<locale>/categories/<category>/`** — a flat segment per content type, parallel to `/products/`; `/categories/` itself has no page.
3. **`/<locale>/catalog/` and `/<locale>/<category>/`** — the shortest category links; category addresses share the namespace with every site route and need a reserved-word list.

## Decision outcome

**Chosen:** Option 1. The address shows that a category is part of the catalog, every prefix of a category address is a real page, and owner-chosen addresses live in their own namespace, so no future site route can collide with a frozen category address. Product addresses stay under `/products/` and do not include the category, so moving a product between categories never changes its address.

Routes: `src/app/[locale]/catalog/page.tsx` and `src/app/[locale]/catalog/[category]/page.tsx` (`generateStaticParams` = locales × published categories, `dynamicParams = false`). An unpublished category address is simply not generated, so the static host serves the site's page-not-found view (spec AC-09).

## Consequences

**Positive**
- No reserved-word validation for category addresses; no collision risk with future routes.
- Natural breadcrumb path for the SEO layer (roadmap step 6).

**Negative**
- Category links are one segment longer than option 3 for stories and bio.
- Product and category addresses are not nested consistently (`/products/<p>/` vs `/catalog/<c>/`).

**Neutral**
- Changing the shape later needs forwarding rules in `public/_redirects` for every shared address — the spec §8 forwarding question.

## Links

- Spec: [[../spec.md]] US-01, US-04, US-08, AC-08, AC-09, AC-11, §8
- SAD: [[../sad.md]] §4 B
- Related ADR: [[0003-use-the-category-file-name-as-the-frozen-address-and-extend-the-git-address-guard]]; product-page ADR-0005
