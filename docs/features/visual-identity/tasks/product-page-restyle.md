---
id: T8
title: "Restyle the product page, Button, Badge and the Direct handoff with role tokens and cap the main photo on phones"
layer: "ui"
deps: ["T1"]
blocks: ["T10"]
acs: ["AC-01", "AC-02", "AC-06", "AC-07"]
files_hint: ["src/features/catalog/product-page.tsx", "src/features/catalog/components/direct-handoff.tsx", "src/components/ui/button.tsx", "src/components/ui/badge.tsx"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T8 — Restyle the product page, Button, Badge and the Direct handoff with role tokens and cap the main photo on phones

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T1 — Define the brand palette and role tokens · **Blocks:** T10 — e2e for the first screen and slow fonts · **Wave:** 2 (parallel with T2 and T4).
- **Lane:** shares `src/features/catalog/product-page.tsx` with T5 — serialized (T5 later changes only the delivery-note key).

## Why (user story)

> _US-02: See a leather workshop at first glance_
>
> **As a** search visitor
> **I want** the first screen to show the brand, the product and its price clearly
> **So that** I understand within seconds that this is a handmade leather workshop
>
> — `spec.md §4, US-02, verbatim` · full text: [spec.md](../spec.md)

This task puts the product page into the brand colours and keeps the name and price on the first screen.

## Inlined context

> Headings, prices and the main buttons are terracotta. Cream marks highlighted blocks, such as the Direct handoff, and is the text colour on terracotta. The near-black brown is for long text, and the darker terracotta only for hover.
>
> — `spec.md §1, colour roles decision, abridged` · full text: [spec.md](../spec.md)

> │   └── ui/                    Button, Badge moved to role tokens
> ├── features/catalog/          ProductPage restyled with role tokens only (no new exports)
>
> — `sad.md §5, building block tree, verbatim` · full text: [sad.md](../sad.md)

> | A tall (portrait) main photo can push the name and price below the first screen at 375 by 667 (AC-02) | Medium | Cap the main photo's height on phones while showing the whole photo; the AC-02 e2e includes a portrait demo photo |
>
> — `sad.md §11, risk row 4, verbatim` · full text: [sad.md](../sad.md)

> This feature adds no client island; the only one stays the Direct handoff.
>
> — `sad.md §4, UI architecture, abridged` · full text: [sad.md](../sad.md)

> **Hard rule:** Styling: Tailwind utilities and shadcn/ui only. No CSS-in-JS, no CSS modules.
>
> — `CLAUDE.md, Rules, Styling, abridged` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Code fact:** the existing e2e specs (`e2e/product-page.spec.ts`, `e2e/direct-handoff.spec.ts`) select by `data-testid` (`price`, `availability`, `delivery`, `direct-handoff`, `profile`, `ready-message`); keep every hook.

**Code fact:** the components use `bg-primary`, `text-primary-foreground`, `bg-muted`, `text-muted-foreground`, `border-border`, `hover:bg-primary/90`. Move hover to the darker-terracotta role token, the Direct handoff block to the cream highlight surface, headings and price to terracotta in `font-serif`; the main `ExportedImage` gets a phone max-height with `object-contain` so the whole photo stays visible.

## Data delta

No DB changes.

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

### AC-06 — domain invariant

> **Given** any text on any page, including prices, dimensions, lead times, labels, buttons and the outline of the copy button
> **When** it is shown over a brand colour
> **Then** it stays readable: text keeps a contrast of at least 4.5 to 1 against its background (3 to 1 for large headings and for the outlines of buttons and labels), and every number is shown with full-height figures, so «1 800 грн» or «11 × 9 см» can never be misread
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — cross-context

> **Given** the catalog holds products with long names in either language and Ukrainian letters such as ї, є, ґ and the apostrophe
> **When** any page shows them in the brand typefaces
> **Then** every letter appears in the same typeface with no missing or substituted glyphs, long names wrap within the layout, and the Instagram profile shown in the header, footer and Direct handoff is always the single one set in the site settings
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

This task owns the page part: terracotta headings and price, role-token pairs only, wrapping of long names (`break-words`), the Direct handoff keeps its handle prop.

## Checklist

- [ ] `src/components/ui/button.tsx` — default: primary bg, on-primary text, hover darker terracotta; outline: outline colour that meets 3:1 on white and cream; focus outline via a role token.
- [ ] `src/components/ui/badge.tsx` — variants on role tokens only.
- [ ] `src/features/catalog/product-page.tsx` — `h1` and price terracotta in `font-serif`; long text near-black brown; main photo capped on phones (`max-h-[…] object-contain` with a spacing value, no raw colour); `break-words` on the title.
- [ ] `src/features/catalog/components/direct-handoff.tsx` — cream highlight surface; copy-button outline ≥ 3:1.
- [ ] `npm run build && npm run test:e2e` — the existing product-page specs stay green.

## Edge cases

| Case | Behaviour |
|---|---|
| Portrait main photo at 375 × 667 | whole photo visible, name and price still above the fold |
| Very long product name | wraps inside the column, no sideways scroll |
| Sold-out product | no price (unchanged), label in the muted badge with ≥ 4.5:1 |
| Copy button outline on cream | ≥ 3:1 |

## Definition of Done

- [ ] `npm test` passes (contrast + raw-value guard over the changed files)
- [ ] `npm run test:e2e` keeps every existing product-page and Direct-handoff spec green
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` clean
