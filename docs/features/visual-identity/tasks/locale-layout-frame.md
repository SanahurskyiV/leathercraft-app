---
id: T6
title: "Wire the fonts and the site frame into the locale layout and restyle the home and per-language 404 pages"
layer: "wiring"
deps: ["T2", "T5"]
blocks: ["T9", "T10"]
acs: ["AC-03", "AC-05", "AC-08"]
files_hint: ["src/app/[locale]/layout.tsx", "src/app/[locale]/not-found.tsx", "src/app/[locale]/page.tsx"]
owner: "developer"
estimate: "S"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T6 — Wire the fonts and the site frame into the locale layout and restyle the home and per-language 404 pages

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T2 — Self-host the brand fonts, T5 — Build SiteHeader and SiteFooter · **Blocks:** T9 — e2e for the frame and both 404 views, T10 — e2e for the first screen and slow fonts · **Wave:** 4.
- **Lane:** own lane (parallel with T7, which owns `src/app/not-found.tsx`).

## Why (user story)

> _US-06: Build later pages in the same look_
>
> **As a** developer
> **I want** every new page to get the header, footer, colours and fonts without restyling
> **So that** the catalog, delivery and English pages arrive already on-brand
>
> — `spec.md §4, US-06, verbatim` · full text: [spec.md](../spec.md)

This task makes the locale layout the one place that gives every `/uk/` and `/en/` page its fonts and frame.

## Inlined context

> │       ├── layout.tsx         applies the font variables, renders SiteHeader · children · SiteFooter
> │       └── not-found.tsx      per-language 404, restyled, inherits the frame from the layout
>
> — `sad.md §5, building block tree, abridged` · full text: [sad.md](../sad.md)

> The locale layout fills them from next-intl and `getSiteSettings`. The per-language "page not found", the home page and the product page get the frame from the locale layout with no per-page code.
>
> — `adr/0004, Decision + Consequences, abridged` · full text: [adr/0004](../adr/0004-render-one-prop-driven-site-frame-in-both-not-found-views.md)

> | Brand identity data | The Instagram handle shown anywhere (header, footer, Direct handoff) comes only from the site settings through `getSiteSettings`; never hard-coded |
>
> — `sad.md §8, Crosscutting row, verbatim` · full text: [sad.md](../sad.md)

> alt settings or strings missing or invalid → fail the build, no page is published; else prebuild every page inside the same header and footer
>
> — `sad.md §6, flow US-04, steps 3–5, abridged` · full text: [sad.md](../sad.md)

> **Hard rule:** Pages: every page is a static route segment under `src/app/[locale]/`. … No API routes, middleware, server actions or ISR: there is no server runtime.
> **Hard rule:** Content access: only `src/lib/content/` reads `content/**`. Everything else calls its functions … never `fs`.
>
> — `CLAUDE.md, Rules, Pages + Content access, abridged` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Code fact:** `[locale]/layout.tsx` renders `<html lang>` and `<body className="min-h-screen antialiased">` with `NextIntlClientProvider`; the per-language 404 and the home page use `font-serif` / `text-muted-foreground` classes already.

## Data delta

No DB changes. Reads `instagramHandle` via `getSiteSettings(locale)` (`data-model.md §Entities, site_settings, abridged`).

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

This task owns the per-language view; T7 owns the site-wide one.

### AC-08 — happy path

> **Given** the developer adds a new page to the site
> **When** the new page is published
> **Then** it shows the same header, footer, palette and typefaces as the product page, and its own markup writes no colour value or typeface of its own: every colour and typeface comes from the shared brand tokens and building blocks
>
> — `spec.md §5, AC-08, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `src/app/[locale]/layout.tsx` — apply both font `variable` classes on `<html>`; render `SiteHeader` · `children` · `SiteFooter`, filled from `getTranslations("Site")`, `getSiteSettings(locale)` and a locale-aware `Link` to `/`; one footer language block (the current locale).
- [ ] `src/app/[locale]/not-found.tsx` — restyle with role tokens; keep the existing `NotFound` strings and nothing about any product.
- [ ] `src/app/[locale]/page.tsx` — restyle with role tokens only.
- [ ] `npm run build` and look at `out/uk/`, `out/en/`, a product page.

## Edge cases

| Case | Behaviour |
|---|---|
| `content/site.json` missing or invalid | the build fails, as today |
| A missing `Site` key in one message file | next-intl fails the build for that locale |
| Unknown slug inside `/uk/products/` | per-language 404 inside the frame, nothing names the product |

## Definition of Done

- [ ] `npm run build` passes; every built `out/{uk,en}/**/index.html` contains the header and footer
- [ ] `npm test` (raw-value guard) passes over the changed pages
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` clean
