---
id: T1
title: "Define the brand palette and role tokens, reset Tailwind's default palette, and guard them with contrast and raw-value tests"
layer: "ui"
deps: []
blocks: ["T2", "T4", "T5", "T8", "T13"]
acs: ["AC-06", "AC-08"]
files_hint: ["src/app/globals.css", "src/lib/brand-tokens.test.ts"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T1 — Define the brand palette and role tokens, reset Tailwind's default palette, and guard them with contrast and raw-value tests

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** — · **Blocks:** T2 — Self-host the brand fonts, T4 — Build BrandLogo, T5 — Build SiteHeader and SiteFooter, T8 — Restyle the product page and primitives, T13 — Register the frame and tokens in the design canon · **Wave:** 1 (root: every other UI task styles itself through these tokens).
- **Lane:** shares `src/app/globals.css` with T2 — serialized (T2 runs after this task).

## Why (user story)

> _US-03: Read product details comfortably_
>
> **As a** visitor
> **I want** names, prices, sizes and descriptions to be easy to read on a phone and on a computer
> **So that** I never misread a price or a size
>
> — `spec.md §4, US-03, verbatim` · full text: [spec.md](../spec.md)

> _US-06: Build later pages in the same look_
>
> **As a** developer
> **I want** every new page to get the header, footer, colours and fonts without restyling
> **So that** the catalog, delivery and English pages arrive already on-brand
>
> — `spec.md §4, US-06, verbatim` · full text: [spec.md](../spec.md)

This task creates the only colour vocabulary the site may use, and the two tests that keep it readable and keep it the only one.

## Inlined context

> Decision (clarify, 2026-12-04): colour roles. The header and footer are terracotta with the cream logo, as on Instagram. The page background is white. Headings, prices and the main buttons are terracotta. Cream marks highlighted blocks, such as the Direct handoff, and is the text colour on terracotta. The near-black brown is for long text, and the darker terracotta only for hover.
>
> — `spec.md §1, colour roles decision, verbatim` · full text: [spec.md](../spec.md)

> | Brand palette | The brand's own colours: terracotta #8C1F02, cream #FFF4C5 and white #FFFFFF. NOT the helper shades the site derives from them (CONTEXT) |
> | Helper shades | The colours the site derives from the palette: darker terracotta for hover, near-black brown for long text, muted text. |
> | Role token | A token named after what a colour does (primary, background, highlight surface, text on primary), pointing at a palette colour. Components use only these. |
>
> — `sad.md §12, Glossary rows, abridged` · full text: [sad.md](../sad.md)

> **Chosen:** Option 1 — `@theme` holds the palette (named after the brand colours and helper shades) and role tokens that point at it; components use only role tokens; Tailwind's default colours are reset so other colour utilities do not exist; tests catch raw colour and typeface values in `src/` and check every listed pair's contrast from `globals.css`. The guard test needs a small allow-list (`globals.css`, `fonts.ts`, and the inline logo SVG, which colours itself through `currentColor`).
>
> — `adr/0003, Decision outcome + Consequences, abridged` · full text: [adr/0003](../adr/0003-separate-brand-palette-and-role-tokens-and-reset-the-default-palette.md)

> | Design tokens | Components use only role tokens; the palette names the brand colours and helper shades; Tailwind's default colours are reset; no hex, `rgb()`, `oklch()`, arbitrary colour utility or inline colour or font style outside `globals.css` |
> | Typography | … full-height figures everywhere through `font-variant-numeric: lining-nums` set once on the body |
>
> — `sad.md §8, Crosscutting rows, abridged` · full text: [sad.md](../sad.md)

> | Contrast of the colour pairs in use | ≥ 4.5:1 for text: terracotta on white and on cream, cream and white on terracotta, near-black brown on white and on cream, muted text on white and on cream; ≥ 3:1 for button and label outlines on white and on cream | unit test over exactly this list of pairs |
>
> — `spec.md §6, contrast row, verbatim` · full text: [spec.md](../spec.md)

> **How verify:** a unit test over exactly this list of pairs, reading the values from `src/app/globals.css`; … a unit test that searches `src/` for raw colour and typeface values (allow-list: `globals.css`, `fonts.ts`, and the inline logo SVG, which colours itself through `currentColor`).
>
> — `sad.md §10, QG-3, abridged` · full text: [sad.md](../sad.md)

> **Hard rule:** Styling: Tailwind utilities and shadcn/ui only. No CSS-in-JS, no CSS modules. Tokens are CSS variables in the `@theme` block of `src/app/globals.css`.
>
> — `CLAUDE.md, Rules, Styling, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Code fact (breakdown time):** today `globals.css` holds placeholder `oklch()` values under the role names `background`, `foreground`, `muted`, `muted-foreground`, `primary`, `primary-foreground`, `border`, used by `Button`, `Badge`, the product page and the Direct handoff. Keep those role names (pointed at the brand palette) so this task commits green; T8 moves the components onto any new role names (highlight surface, primary hover).

**Fallback:** insufficient or contradicted by the code → read the named file in full ([spec.md](../spec.md) · [sad.md](../sad.md) · [adr/](../adr/)) and follow it. Do not guess.

## Data delta

No DB changes.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-06 — domain invariant

> **Given** any text on any page, including prices, dimensions, lead times, labels, buttons and the outline of the copy button
> **When** it is shown over a brand colour
> **Then** it stays readable: text keeps a contrast of at least 4.5 to 1 against its background (3 to 1 for large headings and for the outlines of buttons and labels), and every number is shown with full-height figures, so «1 800 грн» or «11 × 9 см» can never be misread
>
> — `spec.md §5, AC-06, verbatim` · full text: [spec.md](../spec.md)

### AC-08 — happy path

> **Given** the developer adds a new page to the site
> **When** the new page is published
> **Then** it shows the same header, footer, palette and typefaces as the product page, and its own markup writes no colour value or typeface of its own: every colour and typeface comes from the shared brand tokens and building blocks
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] RED: `src/lib/brand-tokens.test.ts` — parse the `@theme` block of `src/app/globals.css`, resolve each role token to its palette value, and assert the WCAG contrast of exactly the spec §6 pair list (text ≥ 4.5, outlines ≥ 3).
- [ ] RED: same file — walk `src/**/*.{ts,tsx,css}` and fail on hex, `rgb(`, `hsl(`, `oklch(`, arbitrary colour utilities (`bg-[#…]`, `text-[…]`), inline `style` colour/`fontFamily`, or a literal font family name, outside the allow-list `src/app/globals.css`, `src/app/fonts.ts`, `src/components/brand-logo.tsx`.
- [ ] GREEN: `src/app/globals.css` — palette tokens (terracotta, cream, white, darker terracotta, near-black brown, muted text) + role tokens pointing at them; reset Tailwind's default colours (`--color-*: initial;` before the brand tokens); keep the existing role names.
- [ ] GREEN: `src/app/globals.css` — set `font-variant-numeric: lining-nums` once on `body`.
- [ ] Choose the helper shades so every listed pair passes; record the chosen values in the test's pair list comments.

## Edge cases

| Case | Behaviour |
|---|---|
| A helper shade is changed and a listed pair falls below its floor | `npm test` fails naming the pair and its ratio |
| A component uses a default Tailwind colour (`bg-red-500`) | no CSS is generated for it (palette reset); the guard does not need to catch it |
| A raw hex is written in a component | the guard test fails naming the file and line |
| The inline logo SVG uses `fill="currentColor"` | allowed — `brand-logo.tsx` is on the allow-list |
| A new pair appears in use that is not in spec §6 | out of scope here — the list is exactly the spec's; a new pair goes back to the spec |

## Definition of Done

- [ ] `npm test` passes with the contrast test over exactly the spec §6 pair list and the raw-value guard over `src/`
- [ ] Tailwind's default palette is reset; `npm run build` passes and existing pages still render with the kept role names
- [ ] `lining-nums` is set once on the body
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` clean
