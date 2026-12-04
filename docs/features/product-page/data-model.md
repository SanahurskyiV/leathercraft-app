---
status: Draft
owner: "developer (Backend Lead)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-04"
feature_size: "M"
---

# Data model — product-page

> **Inputs:** [spec](./spec.md) §5 · [sad](./sad.md) §4 C/D, §5, §6 flows 3–6, §8 · feature ADRs [0002](./adr/0002-filter-hidden-products-in-the-content-layer-and-validate-only-visible-ones-strictly.md), [0003](./adr/0003-use-the-product-file-name-as-the-permanent-page-address-and-guard-reuse-in-the-publication-gate.md) · repo [ADR-0002](../../adr/0002-store-catalog-as-git-content-edited-via-sveltia-cms.md) · [architecture map](../../architecture-map.md) §Datastores, §Migrations · [glossary](../../../CONTEXT.md)

**There is no database.** The persistence layer is JSON files in git (`content/**`), validated by zod in `src/lib/content/schema.ts` and edited through Sveltia CMS (`public/admin/config.yml`). So in this document:

- an **entity** is a JSON document shape (a zod schema); a **column** is a JSON key;
- the **primary key** is the file name, which is the product's slug and page address (ADR-0003);
- an **index** is a lookup the build or the publication gate performs; none is stored, all run in memory over tens to hundreds of files;
- a **migration** is a schema change shipped in one commit with `config.yml` and the demo content (architecture map §Migrations). **No SQL is staged** — `docs/features/product-page/migrations/` deliberately does not exist.

Types below are JSON / zod types. `Localized` = `{ uk: string, en?: string }`; the `en` → `uk` fallback lives only in `resolveLocalized` (CLAUDE.md).

## ER diagram

```mermaid
erDiagram
    CATEGORY ||--o{ PRODUCT : groups
    PRODUCT ||--o{ PRODUCT_PHOTO : "shows in order"
    PRODUCT ||--o{ COLOR : lists
    CATEGORY {
        string slug PK
        localized title
        localized description
        int order
    }
    PRODUCT {
        string slug PK
        boolean hidden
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

`PRODUCT_PHOTO` and `COLOR` are embedded arrays inside the product file (`position` = array index, not a stored key). `SITE_SETTINGS` is a singleton file with no relations.

## Aggregates

| Aggregate root | Owns | Stored as | Written by |
|---|---|---|---|
| **Product** | its photos (ordered, first = main) and its colour list | `content/products/<slug>.json`, photos in `public/images/products/` | owner via the editor, developer by hand |
| **Category** | nothing (referenced by products by slug) | `content/categories/<slug>.json` | same |
| **Site settings** | brand-wide values: Instagram handle, gift-wrapping note | `content/site.json` (new) | same |

The only cross-aggregate reference is `product.category → category.slug`. It is checked by the content layer, never by a foreign key (AC-09).

## Entities

### `product` — `content/products/<slug>.json`

Two layers (ADR-0002). The **base** schema is applied to every file, hidden ones included; it checks only that each key present has the right shape, so a hidden draft may be incomplete (AC-14). The **visible** schema (the publication rules, spec §5) is applied only where `hidden` is not `true`; any failure stops the publication with a plain-Ukrainian reason naming the product and the field (AC-03, AC-04, AC-08, AC-09).

| Key | Type | Base (every file) | Visible (publication rules) | Notes |
|---|---|---|---|---|
| `slug` | string, `^[a-z0-9]+(?:-[a-z0-9]+)*$` | required, must equal the file name | same | PK. Fixed at creation, never reused, never renamed after first publication — guarded from git history (ADR-0003). Unchanged |
| `hidden` | boolean | optional, absent = `false` | — (selects the layer) | **New.** The editor sets `true` on new entries (decision 2026-12-04), so a new product starts as a hidden draft. Existing files without the key stay visible |
| `title` | Localized | optional; empty `uk` allowed | `uk` required, non-blank | Shown as the product name. Key stays `title` (no rename) |
| `description` | Localized | optional; empty `uk` allowed | `uk` required, non-blank | |
| `category` | slug | optional | required, must name an existing category file | AC-09 |
| `price` | number | optional, any number | required, integer > 0 (whole UAH) | Not shown when sold out (spec §5) |
| `availability` | enum `in_stock` \| `made_to_order` \| `sold_out` | optional | required | D1 settled by the spec: mixed assortment. Enum values unchanged |
| `images` | `PRODUCT_PHOTO[]` | optional, default `[]` | at least 1 | Order is the owner's; `images[0]` is the main photo (page first, share card) |
| `materials` | Localized | optional | optional | **New.** Free text. Empty `uk` = absent, left out of the page (AC-13) |
| `dimensions` | Localized | optional | optional | **New.** Short free-text line, e.g. «20 × 10 × 2 см» / «20 × 10 × 2 cm» (decision 2026-12-04: bilingual). Empty = absent |
| `colors` | `COLOR[]` | optional, default `[]` | optional; every entry needs a non-blank `uk` | **New.** For information only, never a selectable variant (CONTEXT.md «Product») |
| `leadTimeDays` | integer | optional, any integer | required and ≥ 1 when `availability = made_to_order`; otherwise **ignored, not rejected** | **New.** Shown as «ready in about N days» (AC-07, AC-08) |
| `embossing` | boolean | optional, absent = `false` | optional | **New.** Name embossing offered. Shown and invited in the message only when not sold out |

**Empty strings.** The editor may save an emptied optional field as `""` or `{ "uk": "" }`. The content layer normalises a blank `uk` (after trim) to "absent" for every optional `Localized` key and drops blank `COLOR` entries before the visible check, so AC-13 holds without the owner deleting keys. A blank `en` falls back to `uk` (existing `resolveLocalized`).

**Derived at build time, never stored:** visibility split (flow 3), the localized view per locale, the ready Direct message (`ready-message.ts`, from `availability` × `embossing` × locale + site settings), the photo alt fallback.

### `product_photo` — embedded in `product.images[]`

| Key | Type | Base | Visible | Notes |
|---|---|---|---|---|
| `src` | string, starts with `/images/products/` | required | same | Unchanged. File under `public/images/products/` |
| `alt` | Localized | **optional now** (was required) | optional | Empty → the product's `title` in the page's locale (spec §5 Photos, SAD §8 Accessibility). Resolved in the content layer |

### `color` — embedded in `product.colors[]`

| Key | Type | Base | Visible | Notes |
|---|---|---|---|---|
| `uk` | string | optional | required, non-blank | The entry itself is a `Localized` |
| `en` | string | optional | optional | Falls back to `uk` |

### `category` — `content/categories/<slug>.json`

**Unchanged by this feature.** `slug` (PK, = file name), `title: Localized` (required), `description?: Localized`, `order: int ≥ 0` (default 0). The product page shows `title` as plain text (spec §5 Category). Deleting a category file that a visible product still names stops the publication (AC-09).

### `site_settings` — `content/site.json` (new singleton)

| Key | Type | Constraint | Notes |
|---|---|---|---|
| `instagramHandle` | string | required, `^[A-Za-z0-9._]{1,30}$` | Builds `ig.me/m/<handle>` and the profile link, and is shown as the profile name next to the ready message (ADR-0004, AC-12). Demo value: the brand's public handle |
| `giftWrapping` | Localized | required, `uk` non-blank | The free gift-wrapping note shown on in-stock and made-to-order pages (AC-01), left out on sold-out pages |

A missing or invalid `site.json` fails the build: every product page needs both values. It is read only through `src/lib/content/` (SAD §5 lists `src/lib/content/site.ts`; the existing `src/lib/site.ts` keeps `SITE_URL` only).

## Indexes (lookups)

Nothing is stored. Each row is a lookup a sequence in `sad.md §6` performs; candidates without a concrete query were dropped (e.g. a lookup by price or by colour has no query in this feature).

| Lookup | Key | Query it serves |
|---|---|---|
| Product by address | file path `content/products/<slug>.json` (the file system enforces uniqueness) | Flow 3 `generateStaticParams` (visible × locale) and the product route; flow 4 «look up the page by locale and address» resolves to the prebuilt `out/<locale>/products/<slug>/index.html` |
| Visible products | in-memory filter `hidden !== true` over all product files | Flow 3 «split products into visible and hidden» — the only source for pages (AC-05, AC-14) |
| Category by slug | in-memory set of category file names | Flow 5 cross-file check (AC-09); flow 3 category name on the page |
| Published addresses | derived from git history of `content/products/` on the deployed branch: an address counts as published once any commit holds its file with `hidden` not `true` | Flow 5 address guard: reuse of a published address by another product, or rename / deletion-and-recreation under a new name of a published file (AC-11, ADR-0003) |

## Derived outputs (written, not modelled)

Listed so later stages do not look for a schema for them (SAD §6 persist notes):

- one prebuilt HTML page per visible product × locale, keyed by locale and address (flow 3);
- the deploy's commit id as a `<meta>` tag in the layout (flow 6, freshness check);
- the gate's failure reasons per commit in the GitHub Actions job summary (flow 5).

## Schema change plan (the repo's "migration")

Ships as **one commit** in `implement` (CLAUDE.md «Schema changes»): `schema.ts` + `index.ts` + `public/admin/config.yml` + demo content + `content/site.json`.

**Compatibility.** Every new key is optional or defaulted, so files written before this change still pass the **base** schema — no expand/backfill/contract on the owner's data is needed (there is none yet). The **visible** rules are stricter than today's schema, and the current demo content breaks them: both demo products have `"images": []` (AC-04) and `demo-card-holder` is `made_to_order` without `leadTimeDays` (AC-08). The same commit therefore backfills the demo content:

| File | Change | Exercises |
|---|---|---|
| `content/site.json` | new: `instagramHandle`, `giftWrapping { uk, en }` | AC-01, AC-02, AC-12 |
| `demo-bifold-wallet.json` | in stock, 3 photos, `materials`, `dimensions`, 2 `colors` | AC-01, AC-02 |
| `demo-card-holder.json` | made to order, `leadTimeDays: 14`, `embossing: true`, ≥ 1 photo | AC-07 |
| `demo-sold-out-*.json` (new) | sold out, ≥ 1 photo, with price present (to prove it is left out) | AC-06 |
| `demo-draft-*.json` (new) | `hidden: true`, no price, no photos | AC-14 (proves the build passes and the page is absent) |
| `public/images/products/demo-*.webp\|jpg` | placeholder product photos (no people, no real-looking personal data) | AC-01, AC-04 |

**CMS (`config.yml`)** mirrors the base layer, because the editor must be able to save an incomplete hidden draft: `hidden` (boolean, `default: true`), `materials` / `dimensions` (object `uk`/`en`, not required), `colors` (list of object `uk`/`en`, not required), `leadTimeDays` (number, int, `min: 1`, not required), `embossing` (boolean, `default: false`); `title`, `description`, `category`, `price`, `availability`, `images` become `required: false`; `images.alt` becomes not required. A new `files` collection `settings` edits `content/site.json`. The editor's own strict checks for visible products are roadmap step 7 (ADR-0002).

**`schema.test.ts`** must follow: the drift check gains the `settings` file collection, and its zod-tree walker must unwrap whatever wrapper implements the blank-string normalisation (e.g. `z.preprocess`/pipe). The existing «broken product» test moves to the visible schema, since the base schema now accepts a missing title.

## Test fixtures

In the repo's form: JSON files in `src/lib/content/__fixtures__/` (precedent: `broken-product.json`), loaded by Vitest. Not under `content/`, so they never reach the build. No personal data is involved anywhere in this model; the fixture handle is `example_brand`.

- `broken-product.json` (existing) — visible, fails slug, title, description, price, availability (AC-03).
- `in-stock-full.json` — 3 photos, materials, dimensions, 2 colours (AC-01).
- `in-stock-no-details.json` — materials / dimensions / colours absent or blank `""` (AC-13 and the blank-string normalisation).
- `visible-no-photos.json` — `images: []` (AC-04).
- `made-to-order-no-lead-time.json` — (AC-08); `in-stock-with-lead-time.json` — passes, lead time ignored.
- `unknown-category.json` — names a category with no file (AC-09).
- `hidden-incomplete.json` — `hidden: true`, no price, no photos: passes base, absent from public functions (AC-14, AC-05).
- `photo-without-alt.json` — alt empty → title fallback.
- `site-valid.json` / `site-bad-handle.json` — site settings shape.
