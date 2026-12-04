---
id: T7
title: "Render the site frame, fonts and both languages' strings in the site-wide 404"
layer: "wiring"
deps: ["T2", "T5"]
blocks: ["T9", "T11"]
acs: ["AC-05"]
files_hint: ["src/app/not-found.tsx"]
owner: "developer"
estimate: "S"
context_budget: "S"
status: "done"
step: "COMMIT"
---

# T7 — Render the site frame, fonts and both languages' strings in the site-wide 404

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T2 — Self-host the brand fonts, T5 — Build SiteHeader and SiteFooter · **Blocks:** T9 — e2e for the frame and both 404 views, T11 — Wire the budgets into CI (it collects this page) · **Wave:** 4.
- **Lane:** own lane (parallel with T6).

## Why (user story)

> _US-05: Wrong links stay on-brand_
>
> **As a** business owner
> **I want** a hidden or missing page to show the branded "page not found" view and nothing else
> **So that** a wrong or old link still feels like my brand and never reveals a withheld product
>
> — `spec.md §4, US-05, verbatim` · full text: [spec.md](../spec.md)

This task gives `out/404.html`, the page a hidden product's address reaches, the same frame as every other page.

## Inlined context

> │   ├── not-found.tsx          site-wide 404 with its own <html>: applies the font variables, imports messages/uk.json + en.json and site settings, renders the frame (ADR-0004)
>
> — `sad.md §5, building block tree, verbatim` · full text: [sad.md](../sad.md)

> the site-wide 404 fills them by importing both message files and reading the site settings. The site-wide 404 has to read the site settings and both message files itself: a small amount of wiring outside next-intl.
>
> — `adr/0004, Decision + Consequences, abridged` · full text: [adr/0004](../adr/0004-render-one-prop-driven-site-frame-in-both-not-found-views.md)

> **Copy on the "page not found" view:** the view a hidden or unknown address reaches is the site-wide one, which cannot know the visitor's language; it stays under the existing bilingual exception to the per-language translation rule and shows each language's existing delivery note, taken from both message files rather than retyped: «Доставка лише по Україні.» and the English note with «no international shipping».
>
> — `spec.md §6.1, Copy on the "page not found" view, verbatim` · full text: [spec.md](../spec.md)

> **Access:** only through `getSiteSettings(locale)` in `src/lib/content/settings.ts` … This includes the site-wide 404 (`src/app/not-found.tsx`, ADR-0004), which has no locale: it calls the function with either locale, because `instagramHandle` is not localized.
>
> — `data-model.md §Entities, site_settings Access, abridged` · full text: [data-model.md](../data-model.md)

> | Hidden products | The frame never names a product; the not-found views add nothing that hints at the hidden one (product-page AC-05 rule kept) |
>
> — `sad.md §8, Crosscutting row, verbatim` · full text: [sad.md](../sad.md)

> **Hard rule:** Use `Link` from `@/i18n/navigation`, not `next/link` (the bilingual global 404 is the only exception).
>
> — `CLAUDE.md, Rules, i18n, abridged` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Code fact:** today `src/app/not-found.tsx` renders its own `<html lang="uk">`, imports `./globals.css`, and inlines «Сторінку не знайдено · Page not found» with `next/link` home links to `/uk/` and `/en/`. Move the heading and home-link strings to the message files (`NotFound` in each) rather than retyping them.

## Data delta

No DB changes. Reads `instagramHandle` via `getSiteSettings("uk")`.

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-05 — authorization

> **Given** the business owner has hidden a product, or a visitor types an address that does not exist
> **When** any visitor opens that address
> **Then** the visitor sees the "page not found" view with the same header and footer as every other page — the logo leading to the Ukrainian home page, a way back to the home page in both languages, the brand's Instagram profile and the delivery note in both languages — and nothing names or hints at the hidden product. Both the site-wide view and the per-language view look this way
>
> — `spec.md §5, AC-05, verbatim` · full text: [spec.md](../spec.md)

## Checklist

- [ ] `src/app/not-found.tsx` — apply both font variables on `<html lang="uk">`; import `messages/uk.json` and `messages/en.json` directly; read the handle with `getSiteSettings("uk")`.
- [ ] Render `SiteHeader` (logo → `/uk/`) and `SiteFooter` with two language blocks (uk, en: delivery note + home link), and the bilingual heading from both `NotFound.heading` values.
- [ ] Style only with role tokens; keep `next/link` or plain `<a>` (documented exception).
- [ ] `npm run build` and open `out/404.html`.

## Edge cases

| Case | Behaviour |
|---|---|
| Address of a hidden product | `out/404.html` with status 404; no product name, slug or photo anywhere in it |
| Unknown address outside `/uk/` and `/en/` | the same view |
| A message key renamed in one file | TypeScript/import fails the build rather than showing a blank |

## Definition of Done

- [ ] `npm run build` passes; `out/404.html` contains the header, the footer, both delivery notes from the message files, home links to `/uk/` and `/en/`, and the handle from `content/site.json`
- [ ] the raw-value guard from T1 passes over `src/app/not-found.tsx`
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` clean
