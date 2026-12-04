---
status: Accepted
owner: "developer (Architect)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-04"
feature_size: "M"
ticket: "roadmap step 2 — product-page"
---

# 0005 — Serve product pages under a shared `products` segment after the locale

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** developer, during the design walk

## Context

A product page address is permanent (spec AC-11, ADR-0003). Repo ADR-0004 already fixes the locale prefix (`/uk/…`, `/en/…`). What remains is the path segment between the locale and the product address. Every later page type (catalog, categories, sitemap, language alternates) will build on it. During the walk the developer raised putting the locale at the end of the URL instead. That was weighed against ADR-0004 and declined: it would supersede a repo-wide decision and replace next-intl's built-in routing with custom code.

## Decision drivers

- Spec AC-11: the address never changes, so the segment can't be revised cheaply later.
- Repo ADR-0004: always locale-prefixed URLs with next-intl.
- Spec §3: language alternates and the sitemap come in step 6. A segment that is identical across locales makes them trivial.

## Considered options

1. **One English segment for both locales:** `/uk/products/<address>/` and `/en/products/<address>/`.
2. **One Ukrainian segment for both locales:** `/uk/vyroby/<address>/` and `/en/vyroby/<address>/`.
3. **A localized segment per locale:** `/uk/vyroby/…` and `/en/products/…`. This gives slightly better search wording but needs a pathname map for every page type from now on.
4. **Locale at the end of the URL:** `/products/<address>/uk/`. This would supersede repo ADR-0004 and needs custom locale routing.

## Decision outcome

**Chosen:** Option 1. Alternates between languages differ only in the locale prefix, it follows ADR-0004 with next-intl's default routing, and the address itself already carries the product's words.

## Consequences

**Positive**
- Language alternates, canonical URLs and the sitemap are a locale swap, with no pathname map.
- No change to the scaffold's routing.

**Negative**
- The Ukrainian page's path has one English word (`products`).

**Neutral**
- Localized segments (Option 3) could be introduced later only with permanent redirects from the old addresses.

## Links

- Spec: [[../spec.md]] AC-11, US-07
- SAD: [[../sad.md]] §5
- Related ADR: [[0003-use-the-product-file-name-as-the-permanent-page-address-and-guard-reuse-in-the-publication-gate]], repo ADR-0004
