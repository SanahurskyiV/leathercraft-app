---
id: T5
title: "Add the shared Site message namespace and build the presentational SiteHeader and SiteFooter"
layer: "ui"
deps: ["T1", "T4"]
blocks: ["T6", "T7", "T13"]
acs: ["AC-03", "AC-07"]
files_hint: ["messages/uk.json", "messages/en.json", "src/components/site-header.tsx", "src/components/site-footer.tsx", "src/components/site-frame.test.ts", "src/features/catalog/product-page.tsx"]
owner: "developer"
estimate: "M"
context_budget: "M"
status: "done"
step: "COMMIT"
---

# T5 — Add the shared Site message namespace and build the presentational SiteHeader and SiteFooter

> **To the executing agent:** work from what is inlined here. Every quote carries its source; if a slice is insufficient, ambiguous, or contradicts the code in front of you, open the named file and follow it. Do not invent the missing part.

## Place in the sequence

- **Blocked by:** T1 — Define the brand palette and role tokens, T4 — Build BrandLogo · **Blocks:** T6 — Wire the frame and fonts into the locale layout, T7 — Render the frame in the site-wide 404, T13 — Register the frame and tokens in the design canon · **Wave:** 3.
- **Lane:** shares `src/features/catalog/product-page.tsx` with T8 — serialized (this task only changes the delivery-note key it reads).

## Why (user story)

> _US-04: Find the brand from any page_
>
> **As a** visitor
> **I want** a header and footer on every page with the logo, the brand's Instagram and the delivery note
> **So that** I can always reach the brand and know where it delivers
>
> — `spec.md §4, US-04, verbatim` · full text: [spec.md](../spec.md)

This task builds the one header and one footer every page will show; T6 and T7 fill them.

## Inlined context

> **Chosen:** Option 1 — `SiteHeader` and `SiteFooter` in `src/components/` are presentational server components that take their strings, home link and Instagram handle as props, and the footer takes one or more language blocks. The locale layout fills them from next-intl and `getSiteSettings`; the site-wide 404 fills them by importing both message files and reading the site settings. The frame components cannot call `useTranslations` themselves, so their props carry every string. Shared strings the frame needs (brand name, profile label, delivery note) move to a shared `Site` message namespace; the product page may keep reading the delivery note from there.
>
> — `adr/0004, Decision + Consequences, abridged` · full text: [adr/0004](../adr/0004-render-one-prop-driven-site-frame-in-both-not-found-views.md)

> │   ├── site-header.tsx        presentational: logo area (fixed size) → home, Instagram profile link
> │   ├── site-footer.tsx        presentational: brand name, Instagram profile, delivery note per language block
> messages/{uk,en}.json          new shared "Site" namespace (brand name, profile label, delivery note, home link)
>
> — `sad.md §5, building block tree, abridged` · full text: [sad.md](../sad.md)

> | Shared frame | Every page renders inside `SiteHeader` / `SiteFooter`, filled through props; the header has a fixed height and stays on one line from 375 px; no link to a page that does not exist yet |
> | Accessibility | … touch targets ≥ 44 px; the logo link's accessible name is the brand name; focus outline uses a role token |
>
> — `sad.md §8, Crosscutting rows, abridged` · full text: [sad.md](../sad.md)

> The header and footer are terracotta with the cream logo, as on Instagram. … Cream … is the text colour on terracotta.
>
> — `spec.md §1, colour roles decision, abridged` · full text: [spec.md](../spec.md)

> The language switcher — it belongs to the English version (roadmap step 5); nothing is reserved for it in the header now, and step 5 fits it in.
>
> — `spec.md §3, Non-goals, verbatim` · full text: [spec.md](../spec.md)

> **Hard rule:** i18n: every user-facing string comes from `messages/{uk,en}.json` or from localized content fields. No hard-coded copy in components. Use `Link` from `@/i18n/navigation`, not `next/link` (the bilingual global 404 is the only exception).
>
> — `CLAUDE.md, Rules, i18n, verbatim` · full text: [CLAUDE.md](../../../../CLAUDE.md)

**Design consequence:** because the site-wide 404 cannot use `@/i18n/navigation`, the frame takes the home link as a prop that is either an element or an `href`; pick the smallest shape that lets T6 pass a locale-aware `Link` and T7 a plain `<a href="/uk/">`.

**Code fact:** the delivery note today is `ProductPage.delivery` in both message files («Доставка лише по Україні.» / «We deliver within Ukraine only; no international shipping.»), read in `product-page.tsx` as `t("delivery")`.

## Data delta

No DB changes. Reads `instagramHandle` from `content/site.json` only through the props the callers pass (`data-model.md §Entities, site_settings, abridged`).

## API contract

Internal — no API surface.

## Acceptance criteria

### AC-03 — happy path

> **Given** a visitor is on any page of the site
> **When** the visitor looks at the header and the footer
> **Then** the header shows the logo, which leads to the home page, and a link to the brand's Instagram profile; the footer shows the brand name, the same Instagram profile and the delivery note already used on product pages, and neither links to a page that does not exist yet
>
> — `spec.md §5, AC-03, verbatim` · full text: [spec.md](../spec.md)

### AC-07 — cross-context

> **Given** the catalog holds products with long names in either language and Ukrainian letters such as ї, є, ґ and the apostrophe
> **When** any page shows them in the brand typefaces
> **Then** every letter appears in the same typeface with no missing or substituted glyphs, long names wrap within the layout, and the Instagram profile shown in the header, footer and Direct handoff is always the single one set in the site settings
>
> — `spec.md §5, AC-07, verbatim` · full text: [spec.md](../spec.md)

This task owns the profile part of AC-07: header and footer render only the handle passed in.

## Checklist

- [ ] `messages/uk.json`, `messages/en.json` — add `Site` (brand name, profile label, home link, delivery note); move `ProductPage.delivery` into `Site.delivery` and change the one `t("delivery")` read in `src/features/catalog/product-page.tsx`.
- [ ] RED: `src/components/site-frame.test.ts` — render both components with a test handle: header has the logo link to the given home and one Instagram link `https://www.instagram.com/<handle>/`; footer has brand name, the same profile link and one delivery note per language block passed; no other links.
- [ ] GREEN: `src/components/site-header.tsx` — fixed-height, one-line terracotta bar (role tokens only), `BrandLogo` inside the home link, Instagram link, touch targets ≥ 44 px.
- [ ] GREEN: `src/components/site-footer.tsx` — terracotta footer, brand name, profile link, `blocks: { lang, delivery, home? }[]`.

## Edge cases

| Case | Behaviour |
|---|---|
| Two language blocks (site-wide 404) | footer shows both delivery notes, each with its `lang` attribute |
| Header at 375 px | stays on one line, no sideways scroll |
| Handle with a dot or underscore | rendered as passed, never altered |
| A link to catalog/delivery/language pages | not present (those pages do not exist yet) |

## Definition of Done

- [ ] `npm test` passes the frame render tests
- [ ] the product page still shows its delivery note (`e2e/product-page.spec.ts` unchanged and green after build)
- [ ] the raw-value guard from T1 still passes
- [ ] every Hard Rule inlined above still holds
- [ ] `npm run lint` + `npm run typecheck` clean
