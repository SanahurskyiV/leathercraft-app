---
id: T1
title: "Add dateAdded and the category photo to the content schema, CMS config and demo content"
layer: "domain"
deps: []
blocks: ["T2", "T3"]
acs: ["AC-05", "AC-07", "AC-09"]
files_hint: ["src/lib/content/schema.ts", "src/lib/content/schema.test.ts", "src/lib/content/__fixtures__/", "public/admin/config.yml", "content/", "public/images/categories/", "public/images/products/"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T1 — Add dateAdded and the category photo to the content schema, CMS config and demo content

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** — · **Blocks:** T2 — Implement the pure listing order and published-category functions in the content layer, T3 — Stop the publication on a future date added and on a category photo outside its folder · **Wave:** 1 (no prerequisites).
- **Lane:** shares `src/lib/content/__fixtures__/` with T3 — serialized.

## Why (user story)

> _US-05: New products come first_
>
> **As a** business owner
> **I want** a product I add to appear near the top of its listings, ordered by a date added that visitors never see
> **So that** followers find new work first without me rearranging anything
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

> _US-07: Prepare products and categories in advance_
>
> **As a** business owner
> **I want** to prepare products and even a whole new category hidden
> **So that** nothing about them shows on the site (no card, tile, count or preview) until I reveal them
>
> — `spec.md §4, US-07, verbatim` · full text: [spec.md](../spec.md)

Gives every product a stored date added the editor fills in, and every category an optional photo with its own description, so the later listing, gate and pruning tasks have the data they order and filter by; the demo catalog gains the categories that prove the empty and hidden-only cases.

## Inlined context

> **Date added** is a day the business owner can set on each product. The catalog editor fills in the day the product is created, and the owner may change it, for example to the day a hidden product is revealed. It only orders listings and is never shown to visitors. A date later than the day of publication is an input mistake. Both days are calendar days in Kyiv time, so a product saved just after midnight never counts as added in the future.
>
> — `spec.md §5, Listing rules «Date added», verbatim` · full text: [spec.md](../spec.md)

> **Category photo:** each category may have one photo set by the owner, with an optional photo description of its own, separate from the category's description. The photo's text alternative is, in order: the photo description in the page's language, the Ukrainian photo description, the category name in the page's language, the Ukrainian category name. A category tile and the category's share preview use the photo; without it, they use the main photo of the first product in that category's listing, with that photo's own description. The photos of a category without a visible product are absent from the published site, as hidden products' photos are.
>
> — `spec.md §5, Listing rules «Category photo», verbatim` · full text: [spec.md](../spec.md)

> **D — The date added is a plain calendar day on the product, checked in the publication gate** (inline; borderline for an ADR, kept inline at the walk). Products gain an optional `dateAdded` field in `YYYY-MM-DD` form, with no time or time zone. The catalog editor's date widget defaults it to today; the owner may change it. `src/lib/content/validate.ts` adds one publication rule: a visible product whose date is later than today's calendar day in `Europe/Kyiv`, computed when the gate runs, stops the publication with a reason naming the product (AC-06). A hidden product's date is not checked. The date only feeds `orderListing` (strategy A) and is never rendered (AC-05).
>
> — `sad.md §4, strategy D, verbatim` · full text: [sad.md](../sad.md)

> - Category schema gains optional `image: { src, alt? }` with `src` under `/images/categories/`; `alt` is localized.
> - `public/admin/config.yml`: the categories collection gets its own `media_folder` / `public_folder`.
>
> — `adr/0004, Decision outcome, abridged` · full text: [adr/0004-store-category-photos-in-their-own-folder-and-prune-unpublished-ones-after-the-build.md](../adr/0004-store-category-photos-in-their-own-folder-and-prune-unpublished-ones-after-the-build.md)

> **Schema changes** (there are no DB migrations) ship in ONE commit with `public/admin/config.yml` and the demo content. `src/lib/content/schema.test.ts` fails on drift.
>
> — `CLAUDE.md §Rules, «Schema changes», verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

> **Risk:** The editor's date widget may save a time or a different format, or default "today" from a browser clock east of Kyiv, so a fresh product could be stopped as "future" near midnight — **Mitigation:** Configure the widget to save `YYYY-MM-DD` only; the schema accepts only that shape and the reason tells the owner what to set; verify the widget's output and default during implement, and again in roadmap step 7
>
> — `sad.md §11, date widget risk, abridged` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

| Key | Type | Base (every file) | Visible (publication rules) | Notes |
|---|---|---|---|---|
| `dateAdded` | string `YYYY-MM-DD`, a real calendar day | optional; `""` / `null` = absent (the existing `blankToUndefined`); a malformed value or an impossible day (`2026-02-30`) fails the shape | optional; when present it must not be later than **today in `Europe/Kyiv`** at gate time | **New** (SAD §4 D). No time, no time zone. The editor's date widget fills in today on new products; the owner may change it (spec §5 Date added). Only feeds `orderListing`; never rendered (AC-05). Absent → the product goes after the dated ones in its group (AC-07). A future date on a visible product stops the publication with a reason naming the product (AC-06); a hidden product's date is not checked |

— `data-model.md §Entities, product, abridged` · full text: [data-model.md](../data-model.md)

| Key | Type | Constraint | Notes |
|---|---|---|---|
| `image` | `CATEGORY_PHOTO` | optional | **New** (ADR-0004). The category's own photo for its home tile and share preview (AC-04) |

— `data-model.md §Entities, category, abridged` · full text: [data-model.md](../data-model.md)

| Key | Type | Constraint | Notes |
|---|---|---|---|
| `src` | string | required, starts with `/images/categories/` | File under `public/images/categories/`. A path outside that folder stops the publication with a reason naming the category (SAD §8 Validation). After the build, a photo not used by a published category is deleted from `out/images/categories/` together with its optimizer variants (ADR-0004, AC-09) |
| `alt` | Localized | optional; blank `uk` = absent (the existing `optionalLocalized`) | The **photo description**, separate from the category `description` (spec §5 Category photo). Text alternative chain, resolved only in the content layer: `alt` in the page's locale → `alt.uk` → `title` in the page's locale → `title.uk`. The `en` → `uk` steps come from `resolveLocalized`; the step to `title` is the content layer's own |

— `data-model.md §Entities, category_photo, abridged` · full text: [data-model.md](../data-model.md)

> - `productBaseSchema` + `dateAdded: blankToUndefined(dateSchema)`, where `dateSchema` = string `^\d{4}-\d{2}-\d{2}$` refined to a real calendar day. `productSchema` (visible) inherits it unchanged.
> - New `categoryImageSchema = { src: z.string().startsWith("/images/categories/"), alt: optionalLocalized }`; `categorySchema` + `image` wrapped so a blank `src` reads as absent.
>
> **CMS (`config.yml`)**
>
> - products: `dateAdded` as `widget: datetime`, `time_format: false`, `date_format: "YYYY-MM-DD"`, `default: "{{now}}"`, `required: false`. Label in Ukrainian, e.g. «Дата додавання (для порядку в каталозі, на сайті не показується)».
> - categories: collection-level `media_folder: /public/images/categories`, `public_folder: /images/categories` (ADR-0004), and an `image` object field with `src` (`widget: image`) and `alt` (object `uk`/`en`, not required), label e.g. «Фото категорії (для плитки й попереднього перегляду)».
> - `schema.test.ts`'s drift walker must reach the nested `image` object of `categorySchema` through its blank-normalising wrapper, the same way it already unwraps `optionalLocalized`.
>
> — `data-model.md §Schema change plan, schema.ts + CMS, verbatim` · full text: [data-model.md](../data-model.md)

Demo backfill (same commit):

| File | Change | Exercises |
|---|---|---|
| `content/categories/wallets.json` | `order: 0` (as now) + `image` with `alt` → `public/images/categories/demo-wallets.jpg` | AC-04 (own photo), AC-03 (has a description) |
| `content/categories/card-holders.json` (new) | `order: 1`, no `image`, no `description`, `title.en` empty | AC-04 (fallback photo), AC-14 (Ukrainian name on English pages), fixed preview description |
| `content/categories/shoppers.json`, `glasses-cases.json` (new) | `order: 2` and `4`, no products | spec §5: a category with no visible product has no page, tile or row entry |
| `content/categories/mini-bags.json` (new) | `order: 3` + `image` → `public/images/categories/demo-mini-bags.jpg` | AC-09: 404 at its address, its photo absent from `out/` |
| `content/products/demo-slim-card-holder.json` (new) | visible, `in_stock`, category `card-holders`, `dateAdded`, 1 photo | AC-04 fallback photo source, AC-05 |
| `content/products/demo-draft-mini-bag.json` (new) | `hidden: true`, category `mini-bags`, 1 photo | AC-09 (category with only hidden products) |
| `demo-bifold-wallet.json` | `dateAdded: "2026-11-20"` | AC-01 order |
| `demo-card-holder.json` | `dateAdded: "2026-11-28"` | AC-01: made to order sorts with in stock |
| `demo-sold-out-key-case.json` | `dateAdded: "2026-12-01"` (newest, still last) | AC-01, AC-12: sold out goes last whatever its date |
| `demo-long-clutch.json` | no `dateAdded` | AC-07: undated after the dated available ones |
| `demo-draft-passport-cover.json` | `dateAdded` set to a **future** day | proves a hidden product's date is not checked (spec §5 Date added) |
| `public/images/categories/demo-*.jpg`, `public/images/products/demo-slim-card-holder-1.jpg`, `demo-draft-mini-bag-1.jpg` | placeholder photos (copies of existing demo photos are fine; no people, no real-looking personal data) | AC-04, AC-09 |
| `public/images/brand/` | demo brand photo (developer asset, not content) | AC-04 catalog preview |

— `data-model.md §Schema change plan, Demo content backfill, verbatim` · full text: [data-model.md](../data-model.md)

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

### AC-05 — happy path

> **Given** the owner adds a new available product to the wallets category, and the catalog editor fills in today as its date added
> **When** the change is published
> **Then** the product appears first among the available products of the wallets page and of the catalog page, and first in the home page's selection, and no page shows its date added
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — happy path

> **Given** a visible product without a date added, in a category whose other available products all have one
> **When** the catalog is published
> **Then** the publication completes and the product appears after the dated available products of its listings and before the sold-out ones
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

### AC-09 — authorization

> **Given** the owner keeps a hidden product in the wallets category and a new category, mini bags, whose only products are hidden
> **When** any visitor opens the home, catalog and category pages, sends their links in Instagram, or opens the mini bags category's address directly
> **Then** no card, tile, navigation entry, preview photo or count reveals the hidden product or the mini bags category, and the mini bags address shows the site's "page not found" view with no trace of the category, and none of the mini bags photos is published, because hiding means withholding even the fact that it exists
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Add `dateSchema` (`^\d{4}-\d{2}-\d{2}$` refined to a real calendar day) and `dateAdded: blankToUndefined(dateSchema)` to `productBaseSchema` — `src/lib/content/schema.ts`
- [ ] Add `categoryImageSchema = { src: startsWith("/images/categories/"), alt: optionalLocalized }` and an optional `image` on `categorySchema`, with a blank `src` read as absent — `src/lib/content/schema.ts`
- [ ] Mirror both in the CMS: product `dateAdded` (`datetime`, `time_format: false`, `date_format: "YYYY-MM-DD"`, `default: "{{now}}"`, not required); categories collection `media_folder` / `public_folder` for `/images/categories` and the `image` object (`src` image widget, `alt` uk/en not required) — `public/admin/config.yml`
- [ ] Teach the drift walker to reach `categorySchema.image` through its wrapper — `src/lib/content/schema.test.ts`
- [ ] Add fixtures `bad-date.json`, `category-with-image.json`, `category-image-no-alt.json`, `category-empty-image.json` and schema tests for them — `src/lib/content/__fixtures__/`
- [ ] Backfill the demo content per the table: four new categories, two new products, `dateAdded` on the existing ones — `content/`
- [ ] Add placeholder photos (copies of existing demo photos) — `public/images/categories/`, `public/images/products/`
- [ ] Skip the `public/images/brand/` row of the backfill table: the brand photo is a developer asset added by T8, not content
- [ ] Check that Sveltia's `datetime` saves a plain `YYYY-MM-DD` (no `T00:00Z` suffix); if not, make `dateSchema` accept and truncate the suffix and note it in the commit

## Edge cases

| Case | Behaviour |
|---|---|
| `dateAdded` saved as `""` or `null` by the editor | Read as absent; the file passes |
| `dateAdded: "2026-02-30"` or `"05.12.2026"` | Fails the base shape (any product, hidden too) |
| `image: { "src": "" }` (emptied photo) | Read as no photo; the file passes |
| `image` without `alt` | Passes; the alt chain falls back to the category name later (T4) |
| Existing files with neither key | Pass unchanged — both keys are optional |
| Product-page e2e (category «Гаманці», hidden passport cover) | Still green: no existing product changes category |

## Definition of Done

- [ ] `npm test` passes, including the drift test over the new `image` object and the new fixtures
- [ ] `npm run build` passes on the backfilled demo content
- [ ] the schema, `config.yml`, demo content and demo photos land in ONE commit
- [ ] `npm run test:e2e` still passes (existing specs untouched)
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
