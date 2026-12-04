---
id: T2
title: "Self-host Cormorant Garamond and Montserrat through next/font/local with a font-file check"
layer: "ui"
deps: ["T1", "T3"]
blocks: ["T6", "T7"]
acs: ["AC-04", "AC-06", "AC-07"]
files_hint: ["src/app/fonts.ts", "src/app/fonts/", "src/app/globals.css", "src/lib/brand-fonts.test.ts"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T2 — Self-host Cormorant Garamond and Montserrat through next/font/local with a font-file check

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T1 — Define the brand palette and role tokens, T3 — Write the fonts-plus-logo budget check · **Blocks:** T6 — Wire the frame and fonts into the locale layout, T7 — Render the frame in the site-wide 404 · **Wave:** 2.
- **Lane:** shares `src/app/globals.css` with T1 — serialized after it.

## Why (user story)

> _US-03: Read product details comfortably_
>
> **As a** visitor
> **I want** names, prices, sizes and descriptions to be easy to read on a phone and on a computer
> **So that** I never misread a price or a size
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

This task ships the brand typefaces with every Ukrainian letter and full-height figures, readable at once on a slow connection.

## Inlined context

> Decision: the heading typeface is Cormorant Garamond … numbers use full-height figures so amounts stay unambiguous. Body text uses Montserrat, the sans from the brand's gift certificate.
> Decision (clarify, 2026-12-04): weights. Body text is Montserrat regular (400), with medium (500) for emphasis and light (300) only for large capital-letter captions. Headings are Cormorant Garamond semibold (600). Both ship Latin and Cyrillic only.
> Decision (clarify, 2026-12-04): on a slow connection the brand typefaces win over zero movement. Text shows at once in a fallback sized to match, and the brand typefaces always replace it.
>
> — `spec.md §1, typeface decisions, abridged` · full text: [spec.md](../spec.md)

> **Chosen:** Option 1 — committed woff2 files through next/font/local — subset Latin + Cyrillic files with `lnum` kept, plus the OFL licence text, in the repo; Next hashes them under `/_next/static/media/`, preloads them and generates a metric-matched fallback. The `font-display: swap` behaviour and the size-adjusted fallback from next/font give AC-04 and the CLS budget by construction. The weight split (one variable file vs static weights per family) is chosen at implement by measured size against the 150 KB budget.
>
> — `adr/0001, Considered options 1 + Decision outcome + Consequences, abridged` · full text: [adr/0001](../adr/0001-self-host-the-brand-fonts-with-next-font-local.md)

> ├── fonts.ts               next/font/local declarations for both typefaces; imported by [locale]/layout.tsx and by not-found.tsx (ADR-0001)
> ├── fonts/                 committed woff2 files (Latin + Cyrillic, lnum kept) + OFL.txt
>
> — `sad.md §5, building block tree, abridged` · full text: [sad.md](../sad.md)

> | Typography | Headings `--font-serif` (Cormorant Garamond 600), body `--font-sans` (Montserrat 400, 500 for emphasis, 300 only for large capital-letter captions) |
> | Font loading | Self-hosted, preloaded, `font-display: swap`, size-adjusted fallback; Latin + Cyrillic only |
>
> — `sad.md §8, Crosscutting rows, abridged` · full text: [sad.md](../sad.md)

> alt a font file lacks a used letter or full-height figures → fail the font check, no page is published
>
> — `sad.md §6, flow US-03, alt branch 2, abridged` · full text: [sad.md](../sad.md)

> | Cormorant Garamond's full-height figures depend on the `lnum` feature surviving in the prepared files | Medium | Keep `lnum` when subsetting; an e2e or unit check that the shipped file exposes `lnum`, plus the owner's visual review of a price |
>
> — `sad.md §11, risk row 3, verbatim` · full text: [sad.md](../sad.md)

> **Hard rule:** Visitor tracking through third-party font hosts: the brand typefaces are served by the site itself, so opening a page contacts no third party.
>
> — `spec.md §6.1, abuse case, verbatim` · full text: [spec.md](../spec.md)

**Fallback:** read [adr/0001](../adr/0001-self-host-the-brand-fonts-with-next-font-local.md) and [sad.md](../sad.md) §8 in full. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-04 — error

> **Given** the brand's fonts fail to load or load slowly, or the logo is not available (it is inline in the page, design ADR-0002)
> **When** a visitor opens a product page
> **Then** the text is readable at once in a fallback typeface sized to match the brand typefaces, which always replace it once they arrive; the brand name shows as text in a logo area of fixed size until the logo is shown, and stays if it is not available; the header keeps its height and nothing overlaps, and any movement stays within the layout-shift budget in §6
>
> — `spec.md §5, AC-04, verbatim` · full text: [spec.md](../spec.md)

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

This task owns the font side of these ACs (fallback + swap, `lnum`, glyph coverage); the logo fallback, wrapping and the profile belong to T4, T10 and T5.

## Checklist

- [ ] Prepare subset woff2 files (Latin + Cyrillic, keep `lnum`): Cormorant Garamond 600, Montserrat 300/400/500 (variable or static — pick by `npm run check:brand-budget`) — `src/app/fonts/`, plus `OFL.txt`.
- [ ] RED: `src/lib/brand-fonts.test.ts` — open each committed woff2 (a small parser or a dev dependency that reads the cmap and GSUB tables) and assert: glyphs for А–Я, а–я, ї, є, ґ, і, Ї, Є, Ґ, І, ’ and ʼ, 0–9, «», ×, the hryvnia sign if used; and a GSUB `lnum` feature in the Cormorant file.
- [ ] GREEN: `src/app/fonts.ts` — `localFont` declarations with `display: "swap"`, `adjustFontFallback`, `preload: true`, `variable: "--font-serif"` / `"--font-sans"`.
- [ ] `src/app/globals.css` — `--font-serif` / `--font-sans` tokens fed by the font variables, with the system fallbacks after them.
- [ ] Measure with T3's check after a build; record the chosen split in a comment in `fonts.ts`.

## Edge cases

| Case | Behaviour |
|---|---|
| A subset drops ґ or the apostrophe | the font check fails, build is not published |
| `lnum` stripped by the subsetter | the font check fails on the Cormorant file |
| Fonts slow | text shows in the size-matched fallback, swaps on arrival |
| Fonts fail | the fallback stays, text remains readable |
| Total over 150 KB | `check:brand-budget` fails; switch variable ↔ static or tighten the subset |

## Definition of Done

- [ ] `npm test` passes the font-file check (glyph coverage + `lnum`)
- [ ] `npm run build` emits the fonts under `out/_next/static/media/` and no page references a third-party font host
- [ ] `npm run check:brand-budget` passes for the fonts alone
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` clean
