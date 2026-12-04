---
id: T4
title: "Build BrandLogo: a fixed-size logo area with an inline-SVG slot and the brand-name text fallback"
layer: "ui"
deps: ["T1"]
blocks: ["T5", "T12"]
acs: ["AC-04"]
files_hint: ["src/components/brand-logo.tsx", "src/components/brand-logo.test.ts"]
owner: "developer"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T4 — Build BrandLogo: a fixed-size logo area with an inline-SVG slot and the brand-name text fallback

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T1 — Define the brand palette and role tokens · **Blocks:** T5 — Build SiteHeader and SiteFooter, T12 — Insert the owner's outlined wordmark · **Wave:** 2.
- **Lane:** shares `src/components/brand-logo.tsx` with T12 — serialized (T12 fills the SVG slot later).

## Why (user story)

> _US-01: Recognise the brand from Instagram_
>
> **As a** social follower
> **I want** the page I open from a shared link to look like the brand I follow
> **So that** I trust it is the same workshop and carry on to buy
>
> — `spec.md §4, US-01, verbatim` · full text: [spec.md](../spec.md)

This task builds the logo area that never moves or overlaps, whether or not the owner's wordmark is in the build yet.

## Inlined context

> **Chosen:** Option 1 — the wordmark is rendered into every page's HTML as SVG paths, coloured through `currentColor` from a token, with the brand name as its accessible name. Without the logo, the logo area shows the brand name as text in the heading typeface, at the same fixed size: the AC-04 fallback. It does not replace the owner's files.
>
> — `adr/0002, Considered options 1 + Consequences, abridged` · full text: [adr/0002](../adr/0002-inline-the-wordmark-as-svg-markup.md)

> │   ├── brand-logo.tsx         inline SVG wordmark via currentColor, brand-name text fallback (ADR-0002)
>
> — `sad.md §5, building block tree, verbatim` · full text: [sad.md](../sad.md)

> The "logo request blocked" case from spec §6 becomes a build without the logo SVG, asserting the brand name as text in the same fixed logo area (ADR-0002).
>
> — `sad.md §10, QG-2, abridged` · full text: [sad.md](../sad.md)

> **Hard rule:** Client components only for small interactivity (language switcher, gallery). Everything else is a server component rendered at build time.
>
> — `CLAUDE.md, Rules, Client components, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Code fact:** Vitest runs `src/**/*.test.ts` in a node environment — render with `react-dom/server`'s `renderToStaticMarkup` and `createElement` (no `.tsx` tests).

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

This task owns the logo half of AC-04.

## Checklist

- [ ] RED: `src/components/brand-logo.test.ts` — with no wordmark, the markup is a fixed-size box (explicit width/height classes) containing the brand name as text; with a wordmark, it is an `<svg>` with `fill="currentColor"`, `role="img"` and the brand name as accessible name, in the same box.
- [ ] GREEN: `src/components/brand-logo.tsx` — server component, props `{ name: string }`; a module-level `WORDMARK` slot (empty until T12) holding the SVG paths; text fallback in `font-serif`; no raw colour (colour from the parent through `currentColor`).

## Edge cases

| Case | Behaviour |
|---|---|
| Build without the wordmark | brand name as text, same box size |
| Long brand name in the fallback | stays inside the fixed box (no wrap overflow, truncation or scale down) |
| Screen reader | reads the brand name once in both states |

## Definition of Done

- [ ] `npm test` passes both render states of `BrandLogo`
- [ ] the raw-value guard from T1 still passes
- [ ] `npm run lint` + `npm run typecheck` clean
