---
id: T6
title: "Prune unpublished category photos from the build output and cache category photos briefly"
layer: "infra"
deps: ["T2"]
blocks: ["T15"]
acs: ["AC-09"]
files_hint: ["scripts/prune-images.ts", "scripts/prune-images.test.ts", "public/_headers", "e2e/cache-headers.spec.ts"]
owner: "developer"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T6 — Prune unpublished category photos from the build output and cache category photos briefly

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T2 — Implement the pure listing order and published-category functions in the content layer · **Blocks:** T15 — Prove on the build that hidden items leave no trace and previews use the right photo · **Wave:** 3 (after T2).
- **Lane:** own lane.

## Why (user story)

> _US-07: Prepare products and categories in advance_
>
> **As a** business owner
> **I want** to prepare products and even a whole new category hidden
> **So that** nothing about them shows on the site (no card, tile, count or preview) until I reveal them
>
> — `spec.md §4, US-07, verbatim` · full text: [spec.md](../spec.md)

Makes sure no photo of a category the owner is preparing can be reached on the published site.

## Inlined context

> **Category photo:** each category may have one photo set by the owner, with an optional photo description of its own, separate from the category's description. The photo's text alternative is, in order: the photo description in the page's language, the Ukrainian photo description, the category name in the page's language, the Ukrainian category name. A category tile and the category's share preview use the photo; without it, they use the main photo of the first product in that category's listing, with that photo's own description. The photos of a category without a visible product are absent from the published site, as hidden products' photos are.
>
> — `spec.md §5, Listing rules «Category photo», verbatim` · full text: [spec.md](../spec.md)

> **E — Category photos have their own folder and are pruned with the categories** ([ADR-0004](./adr/0004-store-category-photos-in-their-own-folder-and-prune-unpublished-ones-after-the-build.md)). An optional category `image` lives in `public/images/categories/`, its own media folder in the editor. After the build, `scripts/prune-images.ts` also deletes every category photo (original and variants) not used by a published category, so an empty category's photo is never published (AC-09). The fixed brand photo for the catalog and home previews is a developer asset in `public/images/brand/`; which photo it is stays open (spec §8).
>
> — `sad.md §4, strategy E, verbatim` · full text: [sad.md](../sad.md)

> - `scripts/prune-images.ts`: a second pass over `out/images/categories/` (originals and optimizer variants) keeps only photos of published categories.
> - `public/_headers`: `/images/categories/*` gets the same short lifetime as product photos.
> - The fixed brand photo is a developer asset in `public/images/brand/`, outside both pruned folders.
>
> — `adr/0004, Decision outcome, abridged` · full text: [adr/0004-store-category-photos-in-their-own-folder-and-prune-unpublished-ones-after-the-build.md](../adr/0004-store-category-photos-in-their-own-folder-and-prune-unpublished-ones-after-the-build.md)

> **Caching** — HTML revalidates on every request; hashed assets immutable; product and category photos `max-age=600` with `stale-while-revalidate`
>
> — `sad.md §8, «Caching», verbatim` · full text: [sad.md](../sad.md)

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

| Lookup / ordering | Key | Query it serves |
|---|---|---|
| Published category photo paths | `image.src` of published categories | Prune step: every other file in `out/images/categories/` (originals and variants) is deleted (F7, AC-09) |

— `data-model.md §Indexes, abridged` · full text: [data-model.md](../data-model.md)

| Key | Type | Constraint | Notes |
|---|---|---|---|
| `src` | string | required, starts with `/images/categories/` | File under `public/images/categories/`. A path outside that folder stops the publication with a reason naming the category (SAD §8 Validation). After the build, a photo not used by a published category is deleted from `out/images/categories/` together with its optimizer variants (ADR-0004, AC-09) |

— `data-model.md §Entities, category_photo, abridged` · full text: [data-model.md](../data-model.md)

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

### AC-09 — authorization

> **Given** the owner keeps a hidden product in the wallets category and a new category, mini bags, whose only products are hidden
> **When** any visitor opens the home, catalog and category pages, sends their links in Instagram, or opens the mini bags category's address directly
> **Then** no card, tile, navigation entry, preview photo or count reveals the hidden product or the mini bags category, and the mini bags address shows the site's "page not found" view with no trace of the category, and none of the mini bags photos is published, because hiding means withholding even the fact that it exists
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Add a second pass over `out/images/categories/` (originals and optimizer variants) keeping only `image.src` of `publishedCategories` — `scripts/prune-images.ts`
- [ ] Leave `out/images/brand/` untouched — `scripts/prune-images.ts`
- [ ] Unit tests with a temporary out dir: published photo and its variants kept, unpublished ones deleted — `scripts/prune-images.test.ts`
- [ ] Add `/images/categories/*` with the product-photo lifetime (`! Cache-Control` first) — `public/_headers`
- [ ] Extend the header check to a category photo — `e2e/cache-headers.spec.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Category with only hidden products and its own photo (demo `mini-bags`) | Photo and all its variants absent from `out/` |
| Published category without a photo | Nothing to keep; folder may be empty |
| Brand photo in `out/images/brand/` | Never pruned |
| Product photo pruning | Unchanged |

## Definition of Done

- [ ] prune unit tests pass
- [ ] after `npm run build`, `out/images/categories/` holds only the demo `wallets` photo and its variants
- [ ] cache-header e2e passes for a category photo
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
