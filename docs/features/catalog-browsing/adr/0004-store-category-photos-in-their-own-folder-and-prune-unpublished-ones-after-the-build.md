---
status: Accepted
owner: "developer (Architect)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-05"
feature_size: "M"
ticket: "roadmap step 3 — catalog-browsing"
---

# 0004 — Store category photos in their own folder and prune unpublished ones after the build

- **Status:** Accepted
- **Date:** 2026-12-05
- **Deciders:** developer, during the design walk

## Context

Each category may have one owner-set photo with an optional photo description, used by its home tile and its share preview (spec §5 Category photo). The photos of a category without a visible product must be absent from the published site, as hidden products' photos are (AC-09). The static export copies everything in `public/` into `out/`; today `scripts/prune-images.ts` runs after the build and the image optimizer and deletes every product photo (original and WebP variants) that no visible product uses. The catalog and home previews use one fixed brand photo whose final choice is open (spec §8).

## Decision drivers

- Quality goal 1 (Visibility integrity): a photo of an unpublished category reachable by its direct URL is a leak.
- Product-page ADR-0002 / prune step: "hidden means absent" is already enforced for product photos after the build.
- Quality goal 2 freshness: a replaced photo under the same file name must not stay cached long (product-page review F7).

## Considered options

1. **Own folder `public/images/categories/` + pruning by published categories** — category photos have their own media folder in the editor; the prune step also removes every category photo not used by a published category.
2. **Shared folder with product photos** — category photos live in `public/images/products/`; the prune step keeps a photo used by a visible product or a published category.

## Decision outcome

**Chosen:** Option 1. Product and category photos never mix, the schema can require the right prefix (`/images/categories/`), and the pruning rule for each folder stays a single, testable condition fed by the published-category set (ADR-0001).

- Category schema gains optional `image: { src, alt? }` with `src` under `/images/categories/`; `alt` is localized.
- `public/admin/config.yml`: the categories collection gets its own `media_folder` / `public_folder`.
- `scripts/prune-images.ts`: a second pass over `out/images/categories/` (originals and optimizer variants) keeps only photos of published categories.
- `public/_headers`: `/images/categories/*` gets the same short lifetime as product photos.
- The fixed brand photo is a developer asset in `public/images/brand/`, outside both pruned folders.

## Consequences

**Positive**
- Hidden categories' photos never ship, by the same mechanism as hidden products' photos.
- Clear paths: a photo's folder says whose it is.

**Negative**
- One more media folder for the owner in the editor, and one more cache rule.
- The optimizer must be configured to process both folders (and the brand folder).

**Neutral**
- If images move to external object storage later (architecture map, ~1 GB), both folders move the same way.

## Links

- Spec: [[../spec.md]] §5 Category photo, Share preview, AC-04, AC-09, §6.1
- SAD: [[../sad.md]] §4 E
- Related ADR: [[0001-derive-listings-and-published-categories-in-the-content-layer]]; product-page ADR-0002
