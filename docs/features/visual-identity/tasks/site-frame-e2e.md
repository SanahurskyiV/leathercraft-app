---
id: T9
title: "Add e2e checks for the frame on every built page, the single handle and both 404 views"
layer: "tests"
deps: ["T6", "T7"]
blocks: []
acs: ["AC-03", "AC-05", "AC-07", "AC-08"]
files_hint: ["e2e/site-frame.spec.ts"]
owner: "developer"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T9 — Add e2e checks for the frame on every built page, the single handle and both 404 views

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T6 — Wire the frame into the locale layout, T7 — Render the frame in the site-wide 404 · **Blocks:** — · **Wave:** 5.
- **Lane:** own lane (parallel with T10 and T11).

## Why (user story)

> _US-04: Find the brand from any page_
>
> **As a** visitor
> **I want** a header and footer on every page with the logo, the brand's Instagram and the delivery note
> **So that** I can always reach the brand and know where it delivers
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

> _US-05: Wrong links stay on-brand_
>
> **As a** business owner
> **I want** a hidden or missing page to show the branded "page not found" view and nothing else
> **So that** a wrong or old link still feels like my brand and never reveals a withheld product
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

This task proves on the built `out/` that the frame is everywhere, links only to real pages and shows one handle.

## Inlined context

> Flow US-06's guard catches hard-coded colour and typeface values only. A page placed outside the locale layout would miss the frame without tripping it, so `plan-tests` should add an e2e assertion that every built page has the header and footer.
>
> — `sad.md §6, Flags for later stages, verbatim` · full text: [sad.md](../sad.md)

> … an e2e assertion that the header, footer and Direct handoff show the same handle as `content/site.json`.
>
> — `sad.md §10, QG-3, How verify, abridged` · full text: [sad.md](../sad.md)

> | The site-wide 404 assembles its strings and site settings outside next-intl | Low | Strings are imported from both message files, never retyped; e2e checks both delivery notes and the handle on `out/404.html` |
>
> — `sad.md §11, risk row 6, verbatim` · full text: [sad.md](../sad.md)

**Code fact:** e2e runs against `npx serve out -l 4173` (`playwright.config.ts`); `e2e/product-page.spec.ts` reads files under `out/` with `fs`. Demo hidden product: `demo-draft-passport-cover` («hidden draft»). Handle in `content/site.json`: `pundyk_leathercraft`.

## Data delta

No DB changes. Reads `content/site.json` `instagramHandle` as the expected value.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-03 — happy path

> **Given** a visitor is on any page of the site
> **When** the visitor looks at the header and the footer
> **Then** the header shows the logo, which leads to the home page, and a link to the brand's Instagram profile; the footer shows the brand name, the same Instagram profile and the delivery note already used on product pages, and neither links to a page that does not exist yet
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

### AC-05 — authorization

> **Given** the business owner has hidden a product, or a visitor types an address that does not exist
> **When** any visitor opens that address
> **Then** the visitor sees the "page not found" view with the same header and footer as every other page — the logo leading to the Ukrainian home page, a way back to the home page in both languages, the brand's Instagram profile and the delivery note in both languages — and nothing names or hints at the hidden product. Both the site-wide view and the per-language view look this way
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — cross-context

> **Given** the catalog holds products with long names in either language and Ukrainian letters such as ї, є, ґ and the apostrophe
> **When** any page shows them in the brand typefaces
> **Then** every letter appears in the same typeface with no missing or substituted glyphs, long names wrap within the layout, and the Instagram profile shown in the header, footer and Direct handoff is always the single one set in the site settings
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

This task owns the profile part of AC-07.

### AC-08 — happy path

> **Given** the developer adds a new page to the site
> **When** the new page is published
> **Then** it shows the same header, footer, palette and typefaces as the product page, and its own markup writes no colour value or typeface of its own: every colour and typeface comes from the shared brand tokens and building blocks
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `e2e/site-frame.spec.ts` — walk every `out/**/*.html`: each has one `<header>` and one `<footer>` with the frame's test hooks.
- [ ] On `/uk/`, `/en/`, a product page per locale and `/404.html`: logo link resolves to an existing page; every internal link in header/footer resolves to a file under `out/`; every Instagram link (header, footer, Direct handoff) equals `https://www.instagram.com/<handle>/` or `https://ig.me/m/<handle>` with the handle from `content/site.json`.
- [ ] `/404.html` and `/uk/products/demo-draft-passport-cover/`: frame present, logo → `/uk/`, home links to `/uk/` and `/en/`, both delivery notes as in the message files, and no text of the hidden product's title or slug.
- [ ] `/uk/products/unknown-slug/` → the per-language 404 view inside the frame.

## Edge cases

| Case | Behaviour |
|---|---|
| A page built outside the locale layout | fails the every-page check |
| A frame link to `/uk/catalog/` (not built yet) | fails the internal-link check |
| A misspelt handle (`pundykleathercraft`) anywhere | fails the handle check |

## Definition of Done

- [ ] `npm run build && npm run test:e2e` passes the new spec and every existing one
- [ ] `npm run lint` + `npm run typecheck` clean
