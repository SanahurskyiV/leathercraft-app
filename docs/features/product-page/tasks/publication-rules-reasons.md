---
id: T2
title: "Turn publication-rule violations into plain-Ukrainian reasons per product and field"
layer: "domain"
deps: ["T1"]
blocks: ["T4"]
acs: ["AC-03", "AC-04", "AC-08", "AC-09", "AC-14"]
files_hint: ["src/lib/content/validate.ts", "src/lib/content/validate.test.ts", "src/lib/content/__fixtures__/"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T2 — Turn publication-rule violations into plain-Ukrainian reasons per product and field

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T1 — Extend the content schema: hidden flag, product details, site settings, CMS and demo content · **Blocks:** T4 — Run the publication gate before every build and write reasons to the CI job summary · **Wave:** 2 (after T1).
- **Lane:** shares `src/lib/content/__fixtures__/` with T1 — serialized.

## Why (user story)

> _US-08: Know when a product can't be published_
>
> **As a** business owner
> **I want** to be told, in plain words, when something about a product stops it from being published
> **So that** a mistake doesn't silently keep the site out of date
>
> — `spec.md §4, US-08, verbatim` · full text: [spec.md](../spec.md)

This task produces the reasons the owner reads; the gate (T4) only prints them and stops the build.

## Inlined context

> validate.ts — publication rules → plain-Ukrainian reasons (product + field), incl. slug field ≠ file name and reused/renamed address
>
> — `sad.md §5, src/lib/content/validate.ts, verbatim` · full text: [sad.md](../sad.md)

> S->>S: check the base shape of every file, hidden ones included
> S->>S: apply the strict publication rules to visible products only
> Note over S: a hidden incomplete product is exempt, one made visible while incomplete is checked like any other (AC-14)
> S-->>G: rule violations per visible product and field
>
> — `sad.md §6, Flow 5 steps 6–9, verbatim` · full text: [sad.md](../sad.md)

> Publication rules (must hold for every product that is not hidden): a Ukrainian name, a Ukrainian description, a price that is a positive whole number of hryvnias, an availability, at least one photo, a category that exists, and, for made-to-order products, a lead time. Materials, dimensions, colours and all English fields are optional.
> Hidden products are exempt: a hidden product may be incomplete and never stops a publication. It must meet every publication rule at the moment it stops being hidden.
>
> — `spec.md §5, Product rules — Publication rules + Hidden products are exempt, verbatim` · full text: [spec.md](../spec.md)

> Validation / errors — Errors happen at build time only. Publication rules produce reasons in plain Ukrainian naming the product and field; any reason fails the build
>
> — `sad.md §8, Validation / errors, verbatim` · full text: [sad.md](../sad.md)

**Scope note:** the address-history part of validate.ts (reuse / rename) is T3; this task covers the rules that need only the current files, including slug field ≠ file name.

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [data-model.md](../data-model.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

Reads only (rules from T1's visible schema): `title.uk`, `description.uk`, `price` (integer > 0), `availability`, `images` (≥ 1), `category` (must name an existing file in `content/categories/`), `leadTimeDays` (≥ 1 when `availability = made_to_order`), `slug` (= file name). No schema change.

— `data-model.md §Entities, product, abridged` · full text: [data-model.md](../data-model.md)

## API contract

Internal — no API surface. (This feature has no HTTP API: every page is prebuilt static HTML, repo ADR-0001.)

## Acceptance criteria

### AC-03 — error

> **Given** the catalog contains a visible product without a Ukrainian name or description, without an availability, or with a price that is not a positive whole number of hryvnias
> **When** the catalog is published
> **Then** the publication is stopped, the public product page keeps showing the last valid version, and the reason names the product and the field that is wrong, ready to be shown to the business owner (how it reaches the owner is §8)
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

### AC-04 — domain invariant

> **Given** the catalog contains a visible product with no photos
> **When** the catalog is published
> **Then** the publication is stopped, the live site stays on the previous complete version, and the reason says that the product needs at least one photo before it can appear on the site, ready to be shown to the business owner (how it reaches the owner is §8)
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

### AC-08 — domain invariant

> **Given** the catalog contains a visible product marked made to order without a lead time
> **When** the catalog is published
> **Then** the publication is stopped, the live site stays on the previous complete version, and the reason says that a made-to-order product must state how many days it takes, ready to be shown to the business owner (how it reaches the owner is §8)
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

### AC-09 — cross-context

> **Given** a visible product points to a category that no longer exists in the catalog
> **When** the catalog is published
> **Then** the publication is stopped, the live site stays on the previous complete version, and the reason names the product that points to a missing category, ready to be shown to the business owner (how it reaches the owner is §8)
>
> — `spec.md §5, AC-09, verbatim` · full text: [spec.md](../spec.md)

### AC-14 — domain invariant

> **Given** the business owner keeps a hidden product with no price and no photos while preparing it
> **When** any other change is published
> **Then** the publication completes and the hidden product stays off the site; once the owner tries to make it visible while it still has no price or photos, the publication is stopped as in AC-03 and AC-04
>
> — `spec.md §5, AC-14, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Define `validateCatalog(): Reason[]` with `Reason = { product: string; field: string; message: string }` (message in Ukrainian) — `src/lib/content/validate.ts`
- [ ] Map each visible-schema issue to one Ukrainian message per field (name, description, price, availability, photos, lead time) — `validate.ts`
- [ ] Add the cross-file checks: unknown category, slug field ≠ file name — `validate.ts`
- [ ] Collect all reasons instead of throwing on the first — `validate.ts`
- [ ] Fixtures `visible-no-photos.json`, `made-to-order-no-lead-time.json`, `in-stock-with-lead-time.json`, `unknown-category.json` and tests — `__fixtures__/`, `validate.test.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Several broken visible products | one reason per product × field, all returned together |
| Hidden product with broken fields | no reason (exempt, AC-14) |
| Same product made visible while still incomplete | reasons as for any visible product (AC-14) |
| Price `1800.5` or `0` | reason names the product and «ціна» |
| In-stock product with `leadTimeDays` | no reason (ignored) |
| Category file deleted while a visible product names it | reason names the product and the missing category (AC-09) |

## Definition of Done

- [ ] unit tests over the fixtures assert the exact product + field of every reason for AC-03, AC-04, AC-08, AC-09
- [ ] a test proves a hidden incomplete product yields no reason (AC-14)
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
