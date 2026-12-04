---
id: T8
title: "Set product page title, description, canonical and share preview card"
layer: "ui"
deps: ["T6"]
blocks: ["T12"]
acs: ["AC-11"]
files_hint: ["src/features/seo/", "src/app/[locale]/products/[slug]/page.tsx", "messages/uk.json", "messages/en.json"]
owner: "developer"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T8 — Set product page title, description, canonical and share preview card

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T6 — Build the product page route and its server component for every availability state · **Blocks:** T12 — Cover the product page states, hidden-product 404 and handoff in Playwright e2e · **Wave:** 3 (after T6).
- **Lane:** shares `messages/en.json, messages/uk.json` with T5; `messages/en.json, messages/uk.json, src/app/[locale]/products/[slug]/page.tsx` with T6; `messages/en.json, messages/uk.json` with T7 — serialized.

## Why (user story)

> _US-07: Find the product in search_
>
> **As a** search visitor
> **I want** each product to have its own page whose title and description name the item and the brand
> **So that** a search result tells me what I'll find before I open it
>
> — `spec.md §4, US-07, verbatim` · full text: [spec.md](../spec.md)

> _US-03: Open a shared link and trust the state_
>
> **As a** social follower
> **I want** a product link shared in Instagram to open that product with its current availability
> **So that** I know whether it's ready, made to order or gone before I write
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

This task makes search results and shared Instagram links name the item and the brand at the product's permanent address.

## Inlined context

> SEO metadata — Every product page sets title, description, canonical and a share preview card (main photo, name, price). hreflang alternates and JSON-LD `Product` come in roadmap step 6 (deviation, §2)
>
> — `sad.md §8, SEO metadata, verbatim` · full text: [sad.md](../sad.md)

> S-->>X: share card with main photo, name and price (no price when sold out)
> S-->>UI: page with title, description and canonical naming product and brand
>
> — `sad.md §6, Flow 4 steps 4 + 8, abridged` · full text: [sad.md](../sad.md)

> Absolute URLs come from `SITE_URL` in `src/lib/site.ts` (`NEXT_PUBLIC_SITE_URL`).
>
> — `CLAUDE.md §Rules, SEO, abridged` · full text: [CLAUDE.md](../../../../CLAUDE.md)

> **i18n:** every user-facing string comes from `messages/{uk,en}.json` or from localized content fields. No hard-coded copy in components. Use `Link` from `@/i18n/navigation`, not `next/link` (the bilingual global 404 is the only exception).
>
> — `CLAUDE.md §Rules, i18n, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

Reads `title`, `description`, `images[0]`, `price`, `availability`, `slug`. No schema change.

## API contract

Internal — no API surface. (This feature has no HTTP API: every page is prebuilt static HTML, repo ADR-0001.)

## Acceptance criteria

### AC-11 — domain invariant

> **Given** a published product
> **When** the business owner changes its name or price and the change is published
> **Then** the product keeps the same page address, so existing shared links and search results still open it, and the page's title and description name the product and the brand in the page's language
>
> — `spec.md §5, AC-11, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Metadata builder `buildProductMetadata(product, locale)` → title «<name> — <brand>», description, canonical `SITE_URL/<locale>/products/<slug>/`, Open Graph image = main photo, price only when not sold out — `src/features/seo/`
- [ ] `generateMetadata` in the route uses it — `src/app/[locale]/products/[slug]/page.tsx`
- [ ] Title / description templates in both languages — `messages/{uk,en}.json` (`ProductPage.meta`)
- [ ] Unit test of the builder — `src/features/seo/*.test.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Name or price changed (AC-11) | canonical unchanged (built from the slug) |
| Sold out | share card without price |
| Main photo is the first `images[]` entry | used as `og:image` with an absolute URL |

## Definition of Done

- [ ] unit test asserts title, description, canonical and OG image per locale; the canonical depends only on locale + slug
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
