---
id: T13
title: "Register the brand tokens, SiteHeader, SiteFooter and BrandLogo in the design canon"
layer: "docs"
deps: ["T1", "T5"]
blocks: []
acs: ["AC-08"]
files_hint: ["docs/design-system.md"]
owner: "developer"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T13 — Register the brand tokens, SiteHeader, SiteFooter and BrandLogo in the design canon

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T1 — Define the brand palette and role tokens, T5 — Build SiteHeader and SiteFooter · **Blocks:** — · **Wave:** 4.
- **Lane:** own lane.

## Why (user story)

> _US-06: Build later pages in the same look_
>
> **As a** developer
> **I want** every new page to get the header, footer, colours and fonts without restyling
> **So that** the catalog, delivery and English pages arrive already on-brand
>
> — `spec.md §4, US-06, verbatim` · full text: [spec.md](../spec.md)

This task tells the next page's author which tokens and building blocks exist.

## Inlined context

> | Brownfield: `docs/architecture-map.md` reflects `a531777`, and `docs/design-system.md` still calls the tokens placeholders and lists Header/Footer as missing | Low | Implement registers SiteHeader, SiteFooter and BrandLogo and the new token names in the design canon; re-run `/sdd:survey` after this feature | developer |
> | Figma variables can drift from the code tokens | Low | The code is the source of truth (design canon); update the Figma variables when `globals.css` changes | developer |
>
> — `sad.md §11, risk rows 8–9, verbatim` · full text: [sad.md](../sad.md)

> Each later page type adds no tokens of its own unless a new role appears, which goes into `globals.css` and the design canon.
>
> — `adr/0003, Consequences, Neutral, verbatim` · full text: [adr/0003](../adr/0003-separate-brand-palette-and-role-tokens-and-reset-the-default-palette.md)

**Code fact:** `docs/design-system.md` has `## Token source` and `## Component inventory`; the inventory says Header, Footer and LanguageSwitcher do not exist in code yet.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-08 — happy path

> **Given** the developer adds a new page to the site
> **When** the new page is published
> **Then** it shows the same header, footer, palette and typefaces as the product page, and its own markup writes no colour value or typeface of its own: every colour and typeface comes from the shared brand tokens and building blocks
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `docs/design-system.md` §Token source — list the palette and role token names with what each role is for; the typeface tokens and weights; `lining-nums` on the body.
- [ ] §Component inventory — add `SiteHeader`, `SiteFooter`, `BrandLogo` (path, props, where they are rendered); LanguageSwitcher stays listed as missing (roadmap step 5).
- [ ] Add a line: Figma variables mirror `globals.css`; update them when it changes.

## Edge cases

| Case | Behaviour |
|---|---|
| A token renamed later in `globals.css` | the canon names it as the code does; the code wins |

## Definition of Done

- [ ] every token name in `docs/design-system.md` exists in `src/app/globals.css` (grep check)
- [ ] the three new components are listed with their real paths
