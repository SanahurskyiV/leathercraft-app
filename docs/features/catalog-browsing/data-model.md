---
status: Draft
owner: "developer (Backend Lead)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-05"
feature_size: "M"
---

# Data model — catalog-browsing

> **Inputs:** [spec](./spec.md) §5 (Listing rules, AC-01–AC-14) · [sad](./sad.md) §4 A/C/D/E, §5, §6 F1–F8, §8 · feature ADRs [0001](./adr/0001-derive-listings-and-published-categories-in-the-content-layer.md), [0003](./adr/0003-use-the-category-file-name-as-the-frozen-address-and-extend-the-git-address-guard.md), [0004](./adr/0004-store-category-photos-in-their-own-folder-and-prune-unpublished-ones-after-the-build.md), [0005](./adr/0005-check-listing-budgets-on-a-generated-200-product-build-in-ci.md) · repo [ADR-0002](../../adr/0002-store-catalog-as-git-content-edited-via-sveltia-cms.md) · [architecture map](../../architecture-map.md) §Datastores, §Migrations · precedent: [product-page data model](../product-page/data-model.md) · [glossary](../../../CONTEXT.md)

**There is no database.** The persistence layer is JSON files in git (`content/**`), validated by zod in `src/lib/content/schema.ts` and edited through Sveltia CMS (`public/admin/config.yml`). The same reading as the product-page data model applies:

- an **entity** is a JSON document shape (a zod schema); a **column** is a JSON key;
- the **primary key** is the file name, which is the slug and the page address;
- an **index** is a lookup or ordering the build or the publication gate computes in memory; nothing is stored;
- a **migration** is a schema change shipped in one commit with `config.yml` and the demo content (architecture map §Migrations). **No SQL is staged**: `docs/features/catalog-browsing/migrations/` deliberately does not exist.

This feature adds **two keys**: `product.dateAdded` and `category.image`. Everything else in the listings (order, the published-category set, the home selection, the photo fallback) is derived at build time and never stored (ADR-0001).

Types below are JSON / zod types. `Localized` = `{ uk: string, en?: string }`; the `en` → `uk` fallback lives only in `resolveLocalized` (CLAUDE.md).

## ER diagram

```mermaid
erDiagram
    CATEGORY ||--o{ PRODUCT : groups
    CATEGORY ||--o| CATEGORY_PHOTO : "shows on tile and preview"
    PRODUCT ||--o{ PRODUCT_PHOTO : "shows in order"
    PRODUCT ||--o{ COLOR : lists
    CATEGORY {
        string slug PK
        localized title
        localized description
        int order
    }
    CATEGORY_PHOTO {
        string src
        localized alt
    }
    PRODUCT {
        string slug PK
        boolean hidden
        string dateAdded
        localized title
        localized description
        string category FK
        int price
        string availability
        localized materials
        localized dimensions
        int leadTimeDays
        boolean embossing
    }
    PRODUCT_PHOTO {
        int position
        string src
        localized alt
    }
    COLOR {
        int position
        localized name
    }
    SITE_SETTINGS {
        string instagramHandle
        localized giftWrapping
    }
```

`CATEGORY_PHOTO` is **new** and embedded in the category file as the optional `image` object (zero or one per category). `PRODUCT.dateAdded` is **new**. `PRODUCT_PHOTO` and `COLOR` stay embedded arrays (`position` = array index). `SITE_SETTINGS` is unchanged and has no relations.

## Aggregates

| Aggregate root | Owns | Stored as | Written by |
|---|---|---|---|
| **Product** | its photos, its colour list, and now its date added | `content/products/<slug>.json`, photos in `public/images/products/` | owner via the editor, developer by hand |
| **Category** | **now** its optional photo with its own description | `content/categories/<slug>.json`, photo in `public/images/categories/` (new folder, ADR-0004) | same |
| **Site settings** | unchanged | `content/site.json` | same |

The only cross-aggregate reference is still `product.category → category.slug`, checked by the content layer (product-page AC-09). The relationship now also runs the other way **as a derived fact**: a category is *published* only while at least one visible product points to it (`publishedCategories`, ADR-0001). That fact is never stored on the category; storing it would let it fall out of step with the products.

The fixed brand photo for the home and catalog previews (`public/images/brand/`) is a developer asset, not content: the owner does not edit it, it has no schema and no editor collection (ADR-0004, spec §8 open question on which photo).

## Entities

### `product` — `content/products/<slug>.json`

Only the change is listed; every other key is as in the [product-page data model](../product-page/data-model.md#product--contentproductsslugjson). The two layers (base for every file, visible for products that are not hidden) are unchanged.

| Key | Type | Base (every file) | Visible (publication rules) | Notes |
|---|---|---|---|---|
| `dateAdded` | string `YYYY-MM-DD`, a real calendar day | optional; `""` / `null` = absent (the existing `blankToUndefined`); a malformed value or an impossible day (`2026-02-30`) fails the shape | optional; when present it must not be later than **today in `Europe/Kyiv`** at gate time | **New** (SAD §4 D). No time, no time zone. The editor's date widget fills in today on new products; the owner may change it (spec §5 Date added). Only feeds `orderListing`; never rendered (AC-05). Absent → the product goes after the dated ones in its group (AC-07). A future date on a visible product stops the publication with a reason naming the product (AC-06); a hidden product's date is not checked |

**Why the future-date rule is not in zod.** "Today" depends on when the gate runs, and SAD §8 makes it injectable for tests. The zod schema stays a pure shape check (format + real day); the date comparison is one rule in `src/lib/content/validate.ts`, beside the other publication rules, with the reason text in its `MESSAGES` table (`dateAdded`). Comparison is plain string comparison of two `YYYY-MM-DD` values; today is `Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv' })`.

### `category` — `content/categories/<slug>.json`

| Key | Type | Constraint | Notes |
|---|---|---|---|
| `slug` | string, `^[a-z0-9]+(?:-[a-z0-9]+)*$` | required, must equal the file name | PK = the **category address** under `/<locale>/catalog/<slug>/` (ADR-0002). **Semantics change:** the owner may correct it until the category is first published; from then on it is frozen and never reused by another category, guarded from git history (ADR-0003, AC-10). The schema itself is unchanged |
| `title` | Localized | required, `uk` non-blank | Unchanged. Renaming it never touches the address (AC-11). Empty `en` → `uk` (AC-14) |
| `description` | Localized | optional | Unchanged. Shown on the category page (AC-03) and used as its share-preview description; absent → a fixed interface text (spec §5 Share preview) |
| `order` | int ≥ 0 | default 0 | Unchanged. Ties are broken by `slug` ascending (spec §5 Category order) |
| `image` | `CATEGORY_PHOTO` | optional | **New** (ADR-0004). The category's own photo for its home tile and share preview (AC-04) |

The category schema has **no hidden flag** and gains none: a category's public existence is derived from its products (spec §5 Category page, AC-09). The category file has no `dateAdded`: categories are ordered by `order` only.

### `category_photo` — embedded in `category.image`

| Key | Type | Constraint | Notes |
|---|---|---|---|
| `src` | string | required, starts with `/images/categories/` | File under `public/images/categories/`. A path outside that folder stops the publication with a reason naming the category (SAD §8 Validation). After the build, a photo not used by a published category is deleted from `out/images/categories/` together with its optimizer variants (ADR-0004, AC-09) |
| `alt` | Localized | optional; blank `uk` = absent (the existing `optionalLocalized`) | The **photo description**, separate from the category `description` (spec §5 Category photo). Text alternative chain, resolved only in the content layer: `alt` in the page's locale → `alt.uk` → `title` in the page's locale → `title.uk`. The `en` → `uk` steps come from `resolveLocalized`; the step to `title` is the content layer's own |

An `image` object whose `src` is blank (the editor's emptied image) is normalised to "no photo", the same way a blank optional `Localized` is (product-page data model §Empty strings). Without a photo, the tile and the preview use the main photo (`images[0]`) of the first product in that category's listing, with that photo's own alt chain.

### `product_photo`, `color`, `site_settings`

Unchanged by this feature.

## Indexes (lookups and orderings)

Nothing is stored. Each row is a computation a sequence in `sad.md §6` performs over the in-memory content (tens to hundreds of files; 200 in the ADR-0005 fixture). Candidates with no concrete query were dropped: a lookup by price, by availability alone, or by `dateAdded` alone has no query here (the visitor has no filter or sort, spec §3), and nothing counts products (§6.1).

| Lookup / ordering | Key | Query it serves |
|---|---|---|
| Listing order `orderListing` | (`availability = sold_out` ? 1 : 0) asc, `dateAdded` desc with absent last within its group, `slug` asc | Every listing: catalog page (F1, AC-01), category page (F3, AC-03), home selection (F2, AC-02); a new dated product first (F5, AC-05), an undated one after the dated (AC-07), a product turned sold out moves after the available ones (AC-12). Locale-independent (AC-14) |
| Visible products by category | `category` over visible products (`hidden !== true`), each group in listing order | Category page content (F3, AC-03); the tile and preview photo fallback = `images[0]` of the group's first product (F4, AC-04) |
| Published categories `publishedCategories` | set of `category` values over visible products, intersected with existing category files | `generateStaticParams` for `/<locale>/catalog/[category]/` (an unpublished address gets no page, AC-09); home tiles and the category row (F2, F1, AC-02); category photo pruning (F7, ADR-0004); the address guard per commit (F8, ADR-0003) |
| Category order | `order` asc, `slug` asc, over published categories | Home tiles and the category row, same order in both (F2, F1; spec §5 Navigation, Category order) |
| Home selection | the first 8 of the catalog listing with `availability ≠ sold_out` | Home page selection (F2, AC-02); empty → block left out (AC-13) |
| Category by slug | in-memory map of category files | Product page category link (F6, AC-08); category page name, description and photo (F3, F4) |
| First published category addresses | derived from git history of `content/categories/` and `content/products/` on the deployed branch: per category lineage, the address it had at the first commit whose whole catalog passes the gate while a visible product points to it (`publishedCategories` over that commit's files) | Address guard: an address change after first publication, or another lineage at a first-published address while holding a visible product, stops the publication (F8, AC-10); a renamed title passes (AC-11). Fails closed without full history (ADR-0003) |
| Published category photo paths | `image.src` of published categories | Prune step: every other file in `out/images/categories/` (originals and variants) is deleted (F7, AC-09) |

## Derived outputs (written, not modelled)

Listed so later stages do not look for a schema for them (SAD §6 persist notes):

- per locale: the home page, the catalog page, and one category page per published category, each with its share-preview metadata (F1–F4);
- `out/images/categories/` holding only published categories' photos (F7);
- the gate's failure reasons per commit in the GitHub Actions job summary, now including the future date added and the category address rules (F5, F8);
- the ADR-0005 fixture: 200 products across five categories written by `scripts/generate-listing-fixture.ts` into a temporary `CONTENT_DIR`; never committed, written through the current schema shape.

## Schema change plan (the repo's "migration")

Ships as **one commit** in `implement` (CLAUDE.md «Schema changes»): `schema.ts` + `public/admin/config.yml` + demo content + demo photos together. The `validate.ts` rules (future date, category image path) and the listing functions can follow in their own commits, since they do not change the stored shape.

**Compatibility.** Both new keys are optional, so every existing product and category file passes the new schema unchanged: no expand / backfill / contract is needed, and there is no owner data yet. Nothing is renamed or removed. Products without `dateAdded` stay valid forever; they are ordered after dated ones (AC-07), which is also how the owner's catalog behaves on day one if the owner imports items without dates.

**`schema.ts`**

- `productBaseSchema` + `dateAdded: blankToUndefined(dateSchema)`, where `dateSchema` = string `^\d{4}-\d{2}-\d{2}$` refined to a real calendar day. `productSchema` (visible) inherits it unchanged.
- New `categoryImageSchema = { src: z.string().startsWith("/images/categories/"), alt: optionalLocalized }`; `categorySchema` + `image` wrapped so a blank `src` reads as absent.

**CMS (`config.yml`)**

- products: `dateAdded` as `widget: datetime`, `time_format: false`, `date_format: "YYYY-MM-DD"`, `default: "{{now}}"`, `required: false`. Label in Ukrainian, e.g. «Дата додавання (для порядку в каталозі, на сайті не показується)».
- categories: collection-level `media_folder: /public/images/categories`, `public_folder: /images/categories` (ADR-0004), and an `image` object field with `src` (`widget: image`) and `alt` (object `uk`/`en`, not required), label e.g. «Фото категорії (для плитки й попереднього перегляду)».
- `schema.test.ts`'s drift walker must reach the nested `image` object of `categorySchema` through its blank-normalising wrapper, the same way it already unwraps `optionalLocalized`.

**Demo content backfill** (same commit). Existing product categories are kept, so the product-page e2e specs (category name «Гаманці», the hidden passport cover) keep passing. The SAD §5 demo set is five categories, one holding only hidden products and one with its own photo:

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

The future date on the hidden demo product must be far enough ahead not to become "past" while the demo is in use (e.g. `2099-01-01`); it stays hidden, so it never reaches a listing.

## Test fixtures

In the repo's form: JSON files in `src/lib/content/__fixtures__/` (precedent: `broken-product.json`, `hidden-incomplete.json`), loaded by Vitest; `orderListing` and `publishedCategories` are pure functions and are tested with inline arrays built from them. Not under `content/`, so they never reach the build. No personal data anywhere in this model.

- `dated-in-stock.json`, `dated-made-to-order.json`, `dated-sold-out.json`, `undated-in-stock.json` — the AC-01 / AC-07 / AC-12 ordering set; plus two products with the same date to prove the `slug` tie-break.
- `future-date-visible.json` — visible, `dateAdded` = injected today + 1 day: one reason naming the product and `dateAdded` (AC-06). The same file with `hidden: true` passes.
- `today-kyiv-boundary` (inline) — injected instant `2026-12-04T22:30:00Z` (= 00:30 on 2026-12-05 in Kyiv) with `dateAdded: "2026-12-05"` passes (spec §5: saved just after midnight never counts as future).
- `bad-date.json` — `dateAdded: "2026-02-30"` and `"05.12.2026"` fail the base shape.
- `category-with-image.json`, `category-image-no-alt.json` (alt chain falls to the title), `category-image-wrong-folder.json` (`src` under `/images/products/` → reason naming the category).
- `category-empty-image.json` — `image: { "src": "" }` reads as no photo.
- Catalog sets (inline) for `publishedCategories`: a category whose products are all hidden; a category with no products; a visible product naming a category → only the last is published (AC-09).
- Listing fixture at scale: `scripts/generate-listing-fixture.ts` (ADR-0005), not a committed file; the order-stability test also runs over it.
