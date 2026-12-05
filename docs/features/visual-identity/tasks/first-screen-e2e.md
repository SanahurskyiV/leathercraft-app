---
id: T10
title: "Add e2e checks for the first screen at both sizes, delayed fonts, and long names"
layer: "tests"
deps: ["T6", "T8"]
blocks: []
acs: ["AC-01", "AC-02", "AC-04", "AC-07"]
files_hint: ["e2e/first-screen.spec.ts", "content/products/", "public/images/products/"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T10 — Add e2e checks for the first screen at both sizes, delayed fonts, and long names

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T6 — Wire the frame into the locale layout, T8 — Restyle the product page · **Blocks:** — · **Wave:** 5.
- **Lane:** own lane (the only task touching `content/` and `public/images/products/`).

## Why (user story)

> _US-02: See a leather workshop at first glance_
>
> **As a** search visitor
> **I want** the first screen to show the brand, the product and its price clearly
> **So that** I understand within seconds that this is a handmade leather workshop
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

This task proves the first screen and the slow-font behaviour on the built pages.

## Inlined context

> **When:** the font requests are delayed, or blocked, while a visitor opens a product page at 375 by 667 and at 1280 by 800.
> **Then:** text is readable at once in the size-matched fallback and is replaced by the brand typefaces when they arrive; the header keeps its height and stays on one line; there is no sideways scroll; CLS ≤ 0.1.
> **How verify:** … e2e with the font requests delayed asserts the CLS budget, the header height and one line, and no sideways scroll at both sizes.
>
> — `sad.md §10, QG-2, abridged` · full text: [sad.md](../sad.md)

> | Phone layout | no sideways scroll; header on one line | e2e at 375 by 667 and 1280 by 800 |
>
> — `spec.md §6, NFR row, verbatim` · full text: [spec.md](../spec.md)

> Cap the main photo's height on phones while showing the whole photo; the AC-02 e2e includes a portrait demo photo
>
> — `sad.md §11, risk row 4, abridged` · full text: [sad.md](../sad.md)

> **Hard rule:** Schema changes … ship in ONE commit with `public/admin/config.yml` and the demo content.
>
> — `CLAUDE.md, Rules, Schema changes, abridged` — this task adds demo content only, no schema change · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Code fact:** demo products: `demo-bifold-wallet` (in stock, 3 landscape photos), `demo-card-holder` (made to order), `demo-sold-out-key-case`, `demo-draft-passport-cover` (hidden). `e2e/product-page.spec.ts` lists the visible slugs explicitly — a new demo product must be added there too, or replace one demo photo with a portrait one instead. CLS can be read in the page with a `PerformanceObserver` on `layout-shift`; delay fonts with `page.route("**/_next/static/media/*.woff2", …)`.

## Data delta

No DB changes. Demo content only: one in-stock demo product with a portrait main photo and a long name containing ї, є, ґ and the apostrophe (valid under the existing schema).

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-01 — happy path

> **Given** a social follower opens a shared link to a published product on a phone
> **When** the page appears
> **Then** the follower sees a terracotta header with the cream logo, a white page, terracotta headings in the heading typeface and prices, and the product as before
>
> — `spec.md §5, AC-01, verbatim` · full text: [spec.md](../spec.md)

### AC-02 — happy path

> **Given** a search visitor opens a published in-stock product on a phone screen 375 by 667 points or a computer screen 1280 by 800
> **When** the first screen appears, before any scrolling
> **Then** the visitor sees the logo, the whole main photo, the product name and its price, and the header fits on one line with no sideways scrolling
>
> — `spec.md §5, AC-02, verbatim` · full text: [spec.md](../spec.md)

### AC-04 — error

> **Given** the brand's fonts fail to load or load slowly, or the logo is not available (it is inline in the page, design ADR-0002)
> **When** a visitor opens a product page
> **Then** the text is readable at once in a fallback typeface sized to match the brand typefaces, which always replace it once they arrive; the brand name shows as text in a logo area of fixed size until the logo is shown, and stays if it is not available; the header keeps its height and nothing overlaps, and any movement stays within the layout-shift budget in §6
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — cross-context

> **Given** the catalog holds products with long names in either language and Ukrainian letters such as ї, є, ґ and the apostrophe
> **When** any page shows them in the brand typefaces
> **Then** every letter appears in the same typeface with no missing or substituted glyphs, long names wrap within the layout, and the Instagram profile shown in the header, footer and Direct handoff is always the single one set in the site settings
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

This task owns the wrapping part of AC-07 and the in-browser part of AC-01, AC-02, AC-04.

## Checklist

- [ ] `content/products/` + `public/images/products/` — the portrait, long-name demo product (or a portrait photo on an existing demo); update the slug list in `e2e/product-page.spec.ts` if a product is added.
- [ ] `e2e/first-screen.spec.ts` — at 375×667 and 1280×800 on the portrait and landscape products: logo area, whole main photo (`boundingBox` bottom ≤ viewport height), `h1` and price inside the viewport; header height equals one line-box; `scrollWidth ≤ clientWidth`.
- [ ] AC-01: computed `background-color` of header is the terracotta token value, body white, `h1` font-family starts with the heading family.
- [ ] Delayed fonts (route held ~2 s): text visible before release; header height unchanged after release; summed `layout-shift` ≤ 0.1; with fonts aborted, text still visible.
- [ ] Long name: `h1` wraps (height > one line) with no horizontal overflow.

## Edge cases

| Case | Behaviour |
|---|---|
| Fonts blocked entirely | fallback stays, everything readable, CLS ≤ 0.1 |
| Portrait photo taller than the phone viewport | capped; whole photo still visible |
| Logo SVG absent (before T12) | brand-name text in the fixed logo area — covered by T4's unit test; here only the area's size is asserted |

## Definition of Done

- [ ] `npm run build && npm run test:e2e` passes the new spec at both sizes and every existing spec
- [ ] `npm run validate` passes on the new demo content
- [ ] `npm run lint` + `npm run typecheck` clean
