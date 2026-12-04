---
id: T6
title: "Build the product page route and its server component for every availability state"
layer: "ui"
deps: ["T1"]
blocks: ["T7", "T8", "T10"]
acs: ["AC-01", "AC-05", "AC-06", "AC-07", "AC-13"]
files_hint: ["src/app/[locale]/products/[slug]/page.tsx", "src/features/catalog/index.ts", "src/features/catalog/product-page.tsx", "src/components/ui/", "messages/uk.json", "messages/en.json"]
owner: "developer"
estimate: "L"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T6 — Build the product page route and its server component for every availability state

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T1 — Extend the content schema: hidden flag, product details, site settings, CMS and demo content · **Blocks:** T7 — Build the Direct handoff island: copy button, Direct link and visible message, T8 — Set product page title, description, canonical and share preview card, T10 — Extend CI with full-history checkout, the publication gate and Lighthouse budgets · **Wave:** 2 (after T1).
- **Lane:** shares `messages/en.json, messages/uk.json` with T5; `messages/en.json, messages/uk.json, src/features/catalog/product-page.tsx` with T7; `messages/en.json, messages/uk.json, src/app/[locale]/products/[slug]/page.tsx` with T8 — serialized.

## Why (user story)

> _US-01: Decide from the page alone_
>
> **As a** search visitor
> **I want** to see the product's photos, price, availability, materials, dimensions and colours on one page
> **So that** I can decide whether I want it without first asking in Instagram
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

> _US-04: Ask about a sold-out item_
>
> **As a** visitor
> **I want** a sold-out product's page to stay reachable, say it's sold out, and let me ask about a similar item
> **So that** an old link or search result still leads to a conversation instead of a dead end
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

> _US-06: Describe made-to-order and personalisation_
>
> **As a** business owner
> **I want** to state a lead time for made-to-order items and mark whether name embossing is offered
> **So that** buyers know what to expect before they write
>
> — `spec.md §4, US-06, verbatim` · full text: [spec.md](../spec.md)

This task renders everything a visitor needs to decide, in the right shape for each availability state; the Direct handoff slot is filled by T7.

## Inlined context

> src/app/[locale]/products/[slug]/page.tsx   route: generateStaticParams (visible products × locales),
>                                             dynamicParams = false, generateMetadata (...), notFound() for unknown slugs
> src/components/ui/                          shadcn/ui primitives added for the page (button, badge)
> src/features/catalog/product-page.tsx       server component: gallery, price, availability, details,
>                                             lead time, embossing and gift-wrapping notes, category name
>
> — `sad.md §5, Internal decomposition, abridged` · full text: [sad.md](../sad.md)

> Page addresses follow ADR-0005: `/<locale>/products/<address>/`.
>
> — `sad.md §5, ADR-0005 line, verbatim` · full text: [sad.md](../sad.md)

> **Pages:** every page is a static route segment under `src/app/[locale]/`. Each dynamic segment exports `generateStaticParams` (locale × slug) and `dynamicParams = false`, and calls `setRequestLocale(locale)`.
>
> — `CLAUDE.md §Rules, Pages, abridged` · full text: [CLAUDE.md](../../../../CLAUDE.md)

> **Product rules (spec §5, abridged):**
> - Empty optional details are left out of the page: no empty row, no placeholder.
> - Dimensions are a short free-text line written by the owner. Colours are a list of colour names, shown for information only.
> - Lead time is a whole number of days, at least 1, shown as «ready in about N days», and only on made-to-order products. A lead time on any other product is ignored.
> - Photos: the owner sets the order, and the first photo is the main one (used on the page first and in the share preview). When the owner leaves a photo description empty, the product name is used as its description.
> - Category: the product page shows its category's name as plain text.
> - Language: on the English page the interface is English, and any empty English field shows the Ukrainian text instead.
> - Sold-out page: keeps the photos, description, materials, dimensions and colours, and leaves out the price, lead time, name-embossing note and gift-wrapping note.
>
> — `spec.md §5, Product rules, abridged` · full text: [spec.md](../spec.md)

> **i18n:** every user-facing string comes from `messages/{uk,en}.json` or from localized content fields. No hard-coded copy in components. Use `Link` from `@/i18n/navigation`, not `next/link` (the bilingual global 404 is the only exception).
>
> — `CLAUDE.md §Rules, i18n, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

> Output encoding — Everything the owner types (names, descriptions, alt texts) is rendered as text by React; no raw HTML insertion anywhere in the page
>
> — `sad.md §8, Output encoding, verbatim` · full text: [sad.md](../sad.md)

> SCR-01 Product page — Shows one product in its current availability (in stock / made to order / sold out) with everything needed to decide, and the Direct handoff. SCR-02 Page not found — Tells the visitor this page doesn't exist and offers a way on, without revealing a hidden product.
>
> — `ux-flows.md, Screen inventory SCR-01 + SCR-02, abridged` · full text: [ux-flows.md](../ux-flows.md)

**Reuse:** Tailwind tokens in `src/app/globals.css`; page pattern from `src/app/[locale]/page.tsx`; existing `src/app/[locale]/not-found.tsx` for SCR-02. New shadcn/ui primitives `button`, `badge` (folder is empty today). Images through `next-image-export-optimizer`. (No `screens.md` — the `screens` stage was not run.)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

Reads (via `getProductBySlug` / `getProducts` / `getCategories` / `getSiteSettings`): `title`, `description`, `images[]` (first = main, `alt` resolved), `price`, `availability`, `materials`, `dimensions`, `colors[]`, `leadTimeDays`, `embossing`, `category` → category `title`, site `giftWrapping`. No schema change.

— `data-model.md §Entities, abridged` · full text: [data-model.md](../data-model.md)

## API contract

Internal — no API surface. (This feature has no HTTP API: every page is prebuilt static HTML, repo ADR-0001.)

## Acceptance criteria

### AC-01 — happy path

> **Given** a published product in stock with three photos, a price, materials, dimensions and two colours
> **When** a search visitor opens its product page
> **Then** the visitor sees the product name, all three photos, the price in hryvnias, the label «in stock», the description, materials, dimensions, the two colours, the free gift wrapping note and the Direct handoff
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-05 — authorization

> **Given** the business owner has marked a product hidden
> **When** any visitor opens that product's address, including an old shared link
> **Then** the visitor gets the site's "page not found" view with no trace of the product, and the product is not offered to search engines, because hiding it means withholding even the fact that it exists, while the owner keeps it intact in the catalog editor
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

### AC-06 — happy path

> **Given** a published product whose availability is sold out
> **When** a visitor opens its product page
> **Then** the page still shows the product's photos, description and details with the label «sold out» and without a price, the buy action is replaced by «ask about a similar item», and that action opens Direct with a ready message naming the sold-out product
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — happy path

> **Given** a published made-to-order product with a lead time of 14 days and name embossing offered
> **When** a visitor opens its product page
> **Then** the visitor sees «made to order», «ready in about 14 days» and a note that name embossing is available, and the ready Direct message names the product as an order request and invites the visitor to add the initials they want
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

### AC-13 — happy path

> **Given** a published in-stock product whose owner left materials, dimensions and colours empty
> **When** a visitor opens its product page
> **Then** the page shows no row, label or placeholder for those details, and everything else from AC-01 is shown as usual
>
> — `spec.md §5, AC-13, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Add shadcn/ui `button` and `badge` — `src/components/ui/`
- [ ] Route with `generateStaticParams` over visible products × locales, `dynamicParams = false`, `setRequestLocale`, `notFound()` — `src/app/[locale]/products/[slug]/page.tsx`
- [ ] Server component: gallery (main photo first, optimized images, localized alt), name, price in UAH, availability badge, description, details list without empty rows, «ready in about N days» only for made to order, embossing note, gift-wrapping note, category name as text; a slot for the handoff — `src/features/catalog/product-page.tsx`, `index.ts`
- [ ] Sold-out branch: no price, lead time, embossing or gift-wrapping note — `product-page.tsx`
- [ ] Labels and availability words in both languages — `messages/uk.json`, `messages/en.json` (namespace `ProductPage`)

## Edge cases

| Case | Behaviour |
|---|---|
| Hidden product address | no page is generated → the site's not-found page (AC-05) |
| Materials / dimensions / colours empty | no row, label or placeholder (AC-13) |
| Made to order with embossing | «made to order», «ready in about 14 days», embossing note (AC-07) |
| Sold out | photos, description, details; no price / lead time / embossing / gift wrapping (AC-06) |
| Lead time on in-stock product | not shown |
| English page, empty English field | Ukrainian text shown |

## Definition of Done

- [ ] `npm run build` emits `out/{uk,en}/products/<slug>/index.html` for each visible demo product and none for the hidden draft
- [ ] component tests (or e2e in T12) assert the AC-01, AC-06, AC-07, AC-13 content per state
- [ ] lint + typecheck clean
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
