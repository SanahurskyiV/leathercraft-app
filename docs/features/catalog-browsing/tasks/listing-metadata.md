---
id: T8
title: "Build the listing share-preview metadata and add the fixed brand photo"
layer: "app"
deps: ["T4"]
blocks: ["T9"]
acs: ["AC-04"]
files_hint: ["src/features/seo/listing-metadata.ts", "src/features/seo/listing-metadata.test.ts", "src/features/seo/index.ts", "public/images/brand/", "messages/uk.json", "messages/en.json"]
owner: "developer"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T8 — Build the listing share-preview metadata and add the fixed brand photo

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T4 — Expose localized listings, published categories with their photo, and the home selection · **Blocks:** T9 — Add the catalog page route with the category row, empty-catalog note and header link · **Wave:** 4 (after T4).
- **Lane:** shares `messages/en.json, messages/uk.json` with T7; shares `messages/en.json, messages/uk.json` with T9; shares `messages/en.json, messages/uk.json` with T10; shares `messages/en.json, messages/uk.json` with T11 — serialized.

## Why (user story)

> _US-04: Share a listing with a preview_
>
> **As a** social follower
> **I want** a catalog or category link sent in Instagram to show a preview with its name and a photo
> **So that** I know what I'm opening
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

Gives every listing link a preview with its name, the brand and a meaningful photo when it is sent in Direct.

## Inlined context

> **Share preview:** every listing page has a title of the form «<page name> — Pundyk Leathercraft», a description, and a photo. A category page's description is the category's own description, or a fixed interface text when the owner wrote none; the catalog and home pages use fixed interface texts. The catalog and home pages use one fixed brand photo; a category page uses its category photo as above.
>
> — `spec.md §5, Listing rules «Share preview», verbatim` · full text: [spec.md](../spec.md)

> **SEO metadata** — Every listing sets title «<page name> — Pundyk Leathercraft», a description (category's own or a fixed interface text), canonical and a share preview image (fixed brand photo for home and catalog, category photo or fallback for a category). Language alternates only on the home page, where they already exist; the rest in roadmap step 6 (deviation, §2)
>
> — `sad.md §8, «SEO metadata», verbatim` · full text: [sad.md](../sad.md)

> ```
> └── listing-metadata.ts                      title «<page name> — Pundyk Leathercraft», description (category's own or
>                                              a fixed text), canonical, share preview image (brand or category photo)
> public/images/brand/                         fixed brand photo for the catalog and home previews (demo for now)
> ```
>
> — `sad.md §5, Internal decomposition, abridged` · full text: [sad.md](../sad.md)

> - [ ] What brand photo do the catalog and home previews use, and what does the home introduction say? Default now: a demo photo and an introduction paraphrasing the Instagram bio.
>
> — `spec.md §8, open question 1, abridged` · full text: [spec.md](../spec.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes. Reads only: the published category from T4 (`title`, `description?`, resolved `photo`).

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

### AC-04 — happy path

> **Given** the owner gave the wallets category its own photo, and the card holders category has none
> **When** a social follower sends the links to both category pages and to the catalog page in Instagram Direct
> **Then** the wallets preview shows the category name with the brand and the category photo, the card holders preview shows the main photo of the first product in that category's listing, and the catalog preview shows the brand photo
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `buildListingMetadata({ pageName, description, image, path, locale })` → title «<page name> — Pundyk Leathercraft», description, canonical, Open Graph image (absolute via `SITE_URL`) — `src/features/seo/listing-metadata.ts`
- [ ] Export from `src/features/seo/index.ts`, modelled on `product-metadata.ts`
- [ ] Add a demo brand photo — `public/images/brand/`
- [ ] Fixed preview descriptions for home, catalog and a category without its own description — `messages/uk.json`, `messages/en.json`
- [ ] Unit tests for the three page kinds and both photo cases — `src/features/seo/listing-metadata.test.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Category with its own description | Preview description = that description |
| Category without description | Fixed interface text |
| Category without photo | Preview photo = main photo of its first listed product |
| Home and catalog | Fixed brand photo and fixed texts |
| Language alternates | Not added for catalog/category (deviation to roadmap step 6) |

## Definition of Done

- [ ] unit tests for each page kind and photo case pass
- [ ] every preview image URL is absolute and exists after build
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
