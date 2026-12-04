---
id: T1
title: "Extend the content schema: hidden flag, product details, site settings, CMS and demo content"
layer: "domain"
deps: []
blocks: ["T2", "T3", "T5", "T6"]
acs: ["AC-04", "AC-05", "AC-13", "AC-14"]
files_hint: ["src/lib/content/schema.ts", "src/lib/content/index.ts", "src/lib/content/settings.ts", "src/lib/content/schema.test.ts", "src/lib/content/__fixtures__/", "public/admin/config.yml", "content/", "public/images/products/"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T1 — Extend the content schema: hidden flag, product details, site settings, CMS and demo content

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** — · **Blocks:** T2 — Turn publication-rule violations into plain-Ukrainian reasons per product and field, T3 — Guard page addresses against reuse and renames using git history, T5 — Compose the ready Direct message per availability, embossing and locale, T6 — Build the product page route and its server component for every availability state · **Wave:** 1 (no dependencies).
- **Lane:** shares `src/lib/content/__fixtures__/` with T2; `src/lib/content/index.ts` with T3 — serialized.

## Why (user story)

> _US-05: Hide a product without deleting it_
>
> **As a** business owner
> **I want** to mark a product hidden
> **So that** I can prepare it in advance or take it off the site without losing its photos and text
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

> _US-06: Describe made-to-order and personalisation_
>
> **As a** business owner
> **I want** to state a lead time for made-to-order items and mark whether name embossing is offered
> **So that** buyers know what to expect before they write
>
> — `spec.md §4, US-06, verbatim` · full text: [spec.md](../spec.md)

This task gives a product its `hidden` flag and the made-to-order / embossing / detail fields, so every later task has the data it renders or validates.

## Inlined context

> The style is the repo's content-site layering: route segments → features → content layer, with direct imports only and no runtime services.
> src/lib/content/
> ├── schema.ts    lenient base schema (every file) + strict visible-product rules
> ├── index.ts     visible / hidden split; public functions return visible only
> └── site.ts      reads content/site.json (Instagram handle, gift-wrapping note)
> content/site.json   brand settings the owner can edit
>
> — `sad.md §5, Internal decomposition — src/lib/content, abridged` · full text: [sad.md](../sad.md)

> **Chosen:** Option 1 (one `visible` / `hidden` split in the content layer). The rule lives in one function that every consumer already has to call, so "hidden means absent" can't be forgotten by a later step. The strict/lenient split keeps drafts editable.
>
> — `adr/0002, Decision outcome, abridged` · full text: [0002-filter-hidden-products-in-the-content-layer-and-validate-only-visible-ones-strictly.md](../adr/0002-filter-hidden-products-in-the-content-layer-and-validate-only-visible-ones-strictly.md)

> **Schema changes** (there are no DB migrations) ship in ONE commit with `public/admin/config.yml` and the demo content. `src/lib/content/schema.test.ts` fails on drift.
>
> — `CLAUDE.md §Rules, Schema changes, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

> **Content access:** only `src/lib/content/` reads `content/**`. Everything else calls its functions (`getProducts(locale)`, `getProductBySlug(slug, locale)`, `getCategories(locale)`), never `fs`.
>
> — `CLAUDE.md §Rules, Content access, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

> SAD §5 lists `src/lib/content/site.ts`; the existing `src/lib/site.ts` (`SITE_URL`) stays as is. Two files with the same base name in different folders — `tasks` may prefer `src/lib/content/settings.ts` to avoid confusion.
>
> — `_audit/data-model-2026-12-04.md, Deviations, verbatim` · full text: [data-model-2026-12-04.md](../_audit/data-model-2026-12-04.md)

**Decision for this breakdown:** the site-settings reader is `src/lib/content/settings.ts` (not `site.ts`).

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

Product file `content/products/<slug>.json` — two layers (base on every file, visible rules only where `hidden` is not `true`):

| Key | Type | Base | Visible | Change |
|---|---|---|---|---|
| `slug` | kebab-case string | required, = file name | same | unchanged |
| `hidden` | boolean | optional, absent = `false` | — selects the layer | added; CMS `default: true` |
| `title`, `description` | Localized | optional, blank `uk` allowed | `uk` non-blank | relaxed in base |
| `category` | slug | optional | required, existing category | relaxed in base |
| `price` | number | optional | integer > 0 | relaxed in base |
| `availability` | `in_stock`\|`made_to_order`\|`sold_out` | optional | required | relaxed in base |
| `images[]` | `{ src, alt? }` | default `[]` | ≥ 1; `alt` optional | `alt` now optional |
| `materials`, `dimensions` | Localized | optional | optional | added |
| `colors[]` | Localized | default `[]` | each `uk` non-blank | added |
| `leadTimeDays` | integer | optional | ≥ 1 when made to order, else ignored | added |
| `embossing` | boolean | absent = `false` | optional | added |

Blank `uk` (after trim) on any optional Localized key = absent; blank colour entries dropped.

`content/site.json` (new singleton): `instagramHandle` string `^[A-Za-z0-9._]{1,30}$` required · `giftWrapping` Localized required.

Demo backfill in the same commit: `content/site.json`; `demo-bifold-wallet` in stock with 3 photos, materials, dimensions, 2 colours; `demo-card-holder` made to order, `leadTimeDays: 14`, `embossing: true`, ≥ 1 photo; new `demo-sold-out-*` (sold out, photo, price present); new `demo-draft-*` (`hidden: true`, no price, no photos); placeholder photos in `public/images/products/` (no people).

CMS: mirrors the **base** layer (`required: false` on title, description, category, price, availability, images, images.alt; new widgets for the added keys; new `files` collection `settings` → `content/site.json`).

— `data-model.md §Entities + §Schema change plan, abridged` · full text: [data-model.md](../data-model.md)

## API contract

Internal — no API surface. (This feature has no HTTP API: every page is prebuilt static HTML, repo ADR-0001.)

## Acceptance criteria

### AC-04 — domain invariant

> **Given** the catalog contains a visible product with no photos
> **When** the catalog is published
> **Then** the publication is stopped, the live site stays on the previous complete version, and the reason says that the product needs at least one photo before it can appear on the site, ready to be shown to the business owner (how it reaches the owner is §8)
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

### AC-05 — authorization

> **Given** the business owner has marked a product hidden
> **When** any visitor opens that product's address, including an old shared link
> **Then** the visitor gets the site's "page not found" view with no trace of the product, and the product is not offered to search engines, because hiding it means withholding even the fact that it exists, while the owner keeps it intact in the catalog editor
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

### AC-13 — happy path

> **Given** a published in-stock product whose owner left materials, dimensions and colours empty
> **When** a visitor opens its product page
> **Then** the page shows no row, label or placeholder for those details, and everything else from AC-01 is shown as usual
>
> — `spec.md §5, AC-13, verbatim` · full text: [spec.md](../spec.md)

### AC-14 — domain invariant

> **Given** the business owner keeps a hidden product with no price and no photos while preparing it
> **When** any other change is published
> **Then** the publication completes and the hidden product stays off the site; once the owner tries to make it visible while it still has no price or photos, the publication is stopped as in AC-03 and AC-04
>
> — `spec.md §5, AC-14, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Split `productSchema` into a base schema (every file) and a visible schema (publication rules) with the blank-string normalisation — `src/lib/content/schema.ts`
- [ ] Add `siteSettingsSchema` and a reader `getSiteSettings(locale)` — `src/lib/content/schema.ts`, `src/lib/content/settings.ts`
- [ ] `readCollection` parses products with the base schema; `getProducts` / `getProductBySlug` return visible products only, strictly parsed, with `alt` falling back to the localized title and colours / details resolved per locale — `src/lib/content/index.ts`
- [ ] Mirror the base layer and the `settings` file collection — `public/admin/config.yml`
- [ ] Backfill the demo content and add placeholder photos — `content/`, `public/images/products/`
- [ ] Extend the drift test (settings collection, unwrap the normalisation wrapper), move the broken-product test to the visible schema, add fixtures `hidden-incomplete.json`, `in-stock-no-details.json`, `photo-without-alt.json` — `src/lib/content/schema.test.ts`, `__fixtures__/`

## Edge cases

| Case | Behaviour |
|---|---|
| A file without `hidden` (old content) | visible, checked by the visible rules |
| Hidden file with no price and no photos | passes base; never returned by `getProducts` / `getProductBySlug` (AC-14, AC-05) |
| Optional field saved as `""` or `{ "uk": "" }` | treated as absent, so no detail row is produced (AC-13) |
| `leadTimeDays` on an in-stock product | accepted and ignored, never shown |
| Photo with empty `alt` | alt = product title in the page's locale |
| `site.json` missing or handle invalid | build fails with the file and field named |

## Definition of Done

- [ ] `npm test` passes, including the extended CMS drift test and the new fixtures
- [ ] `npm run build` passes on the backfilled demo content; the hidden demo draft produces no page
- [ ] a unit test proves no hidden product is returned by any public content function
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
