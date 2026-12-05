---
id: T3
title: "Stop the publication on a future date added and on a category photo outside its folder"
layer: "domain"
deps: ["T1"]
blocks: []
acs: ["AC-06"]
files_hint: ["src/lib/content/validate.ts", "src/lib/content/validate.test.ts", "scripts/validate-content.ts", "scripts/validate-content.test.ts", "src/lib/content/__fixtures__/"]
owner: "developer"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T3 — Stop the publication on a future date added and on a category photo outside its folder

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T1 — Add dateAdded and the category photo to the content schema, CMS config and demo content · **Blocks:** — · **Wave:** 2 (after T1).
- **Lane:** shares `src/lib/content/__fixtures__/` with T1 — serialized.

## Why (user story)

> _US-05: New products come first_
>
> **As a** business owner
> **I want** a product I add to appear near the top of its listings, ordered by a date added that visitors never see
> **So that** followers find new work first without me rearranging anything
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

Turns the input mistake «date added in the future» into a stopped publication with a reason the owner can act on.

## Inlined context

> **Date added** is a day the business owner can set on each product. The catalog editor fills in the day the product is created, and the owner may change it, for example to the day a hidden product is revealed. It only orders listings and is never shown to visitors. A date later than the day of publication is an input mistake. Both days are calendar days in Kyiv time, so a product saved just after midnight never counts as added in the future.
>
> — `spec.md §5, Listing rules «Date added», verbatim` · full text: [spec.md](../spec.md)

> **D — The date added is a plain calendar day on the product, checked in the publication gate** (inline; borderline for an ADR, kept inline at the walk). Products gain an optional `dateAdded` field in `YYYY-MM-DD` form, with no time or time zone. The catalog editor's date widget defaults it to today; the owner may change it. `src/lib/content/validate.ts` adds one publication rule: a visible product whose date is later than today's calendar day in `Europe/Kyiv`, computed when the gate runs, stops the publication with a reason naming the product (AC-06). A hidden product's date is not checked. The date only feeds `orderListing` (strategy A) and is never rendered (AC-05).
>
> — `sad.md §4, strategy D, verbatim` · full text: [sad.md](../sad.md)

> **Validation / errors** — Errors happen at build time only. Publication rules produce plain-Ukrainian reasons naming the product (or category) and the field; any reason fails the build. New: a visible product's `dateAdded` later than today in Europe/Kyiv; a category `image` outside `/images/categories/`
>
> — `sad.md §8, «Validation / errors», verbatim` · full text: [sad.md](../sad.md)

> **QG-7. Date added never in the future**
> - **When:** a visible product's date added is a day after the day of publication in Kyiv time, and the catalog is published (spec AC-06).
> - **Then:** "the publication is stopped, the live site stays on its last complete version", and the reason names the product and says that the date added cannot be in the future; a product saved just after midnight Kyiv time with today's date is never treated as future.
> - **How verify:** unit tests of the rule with an injected "today", including the 23:59/00:01 boundary in `Europe/Kyiv` and a hidden product with a future date (not checked); a CI test that runs the gate on a future-dated fixture and asserts a non-zero exit and the reason in the job summary.
>
> — `sad.md §10, QG-7, verbatim` · full text: [sad.md](../sad.md)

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
| `src` | string | required, starts with `/images/categories/` | File under `public/images/categories/`. A path outside that folder stops the publication with a reason naming the category (SAD §8 Validation). After the build, a photo not used by a published category is deleted from `out/images/categories/` together with its optimizer variants (ADR-0004, AC-09) |

— `data-model.md §Entities, category_photo, abridged` · full text: [data-model.md](../data-model.md)

> **Why the future-date rule is not in zod.** "Today" depends on when the gate runs, and SAD §8 makes it injectable for tests. The zod schema stays a pure shape check (format + real day); the date comparison is one rule in `src/lib/content/validate.ts`, beside the other publication rules, with the reason text in its `MESSAGES` table (`dateAdded`). Comparison is plain string comparison of two `YYYY-MM-DD` values; today is `Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv' })`.
>
> — `data-model.md §Entities, product, verbatim` · full text: [data-model.md](../data-model.md)

## API contract

Internal — no API surface. The site has no runtime endpoints (static export, repo ADR-0001).

## Acceptance criteria

### AC-06 — error

> **Given** the owner sets a visible product's date added to a day after the day of publication
> **When** the catalog is published
> **Then** the publication is stopped, the live site stays on its last complete version, and the reason names the product and says that the date added cannot be in the future, ready to be shown to the business owner (how it reaches the owner is the product-page spec's open question)
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] Add a `today` option (default: today in `Europe/Kyiv` via `Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv' })`) to the catalog check — `src/lib/content/validate.ts`
- [ ] Add the rule: a visible product with `dateAdded > today` → one reason, field `dateAdded`, plain-Ukrainian message saying the date added cannot be in the future; hidden products skipped — `src/lib/content/validate.ts`
- [ ] Add a category reason for `image` (photo must be uploaded through the category photo field, i.e. under `/images/categories/`) to `CATEGORY_MESSAGES` — `src/lib/content/validate.ts`
- [ ] Fixtures `future-date-visible.json`, `category-image-wrong-folder.json`; unit tests incl. the Kyiv midnight boundary — `src/lib/content/validate.test.ts`
- [ ] Gate test: a future-dated fixture gives a non-zero exit and the reason in the summary — `scripts/validate-content.test.ts`

## Edge cases

| Case | Behaviour |
|---|---|
| Visible product, `dateAdded` = today in Kyiv | Passes |
| Injected instant `2026-12-04T22:30:00Z` (00:30 on 5 Dec in Kyiv), `dateAdded: "2026-12-05"` | Passes — never counts as future |
| Hidden product with `dateAdded: "2099-01-01"` | Passes (hidden products are not checked) |
| Visible product without `dateAdded` | Passes (AC-07) |
| Category `image.src` under `/images/products/` | Stops with a reason naming the category and `image` |
| Several broken products | All reasons collected in one run |

## Definition of Done

- [ ] unit tests for the date rule (incl. boundary and hidden case) and the category-photo reason pass
- [ ] `npm run validate` on a future-dated fixture exits non-zero with the reason naming the product
- [ ] `npm run validate` on the demo content passes
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` + `npm test` clean
