---
status: Accepted
owner: "developer (Architect)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-04"
feature_size: "S"
ticket: "roadmap step — visual-identity"
---

# 0004 — Render one prop-driven site frame in both not-found views

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** developer, during the design walk

## Context

Every page gets the same header (logo to home, Instagram profile) and footer (brand name, the same profile, the delivery note) (spec AC-03). Pages inside `/uk/` and `/en/` share `src/app/[locale]/layout.tsx`, which has next-intl. The site-wide "page not found" view `src/app/not-found.tsx` (exported as `out/404.html`, the one a hidden product's address reaches) sits outside that layout and cannot use next-intl. AC-05 requires it to show the same header and footer, the logo leading to the Ukrainian home page, home links and delivery notes in both languages, with the notes taken from both message files rather than retyped (spec §6.1).

## Decision drivers

- Spec AC-03, AC-05, AC-07: one frame everywhere; the single Instagram profile from the site settings.
- Spec §6.1: the bilingual copy comes from `messages/uk.json` and `messages/en.json`, not retyped.
- Spec US-06 / AC-08: later pages, and the language switcher in roadmap step 5, inherit the frame without restyling.
- §2: the site-wide 404 is the documented exception to next-intl.

## Considered options

1. **One prop-driven frame** — `SiteHeader` and `SiteFooter` in `src/components/` are presentational server components that take their strings, home link and Instagram handle as props, and the footer takes one or more language blocks. The locale layout fills them from next-intl and `getSiteSettings`; the site-wide 404 fills them by importing both message files and reading the site settings.
2. **next-intl components plus a separate 404 variant** — the header and footer read strings with `useTranslations`, and the site-wide 404 has its own bilingual copy of both.

## Decision outcome

**Chosen:** Option 1. There is one markup for the frame, so the least-visited page cannot drift from the rest of the site, which is the failure AC-05 exists to prevent. The copy stays in the message files, and the Instagram handle always comes from the site settings (AC-07).

## Consequences

**Positive**
- One header and one footer to change; the language switcher (roadmap step 5) lands in one place.
- The per-language "page not found", the home page and the product page get the frame from the locale layout with no per-page code.
- The global 404 reuses the existing message keys instead of carrying its own text.

**Negative**
- The frame components cannot call `useTranslations` themselves, so their props carry every string.
- The site-wide 404 has to read the site settings and both message files itself: a small amount of wiring outside next-intl.

**Neutral**
- Shared strings the frame needs (brand name, profile label, delivery note) move to a shared `Site` message namespace; the product page may keep reading the delivery note from there.

## Links

- Spec: [[../spec.md]] AC-03, AC-05, AC-07, AC-08, §6.1
- SAD: [[../sad.md]] §4, §5, §6
- Related ADR: [[0002-inline-the-wordmark-as-svg-markup]] (the logo inside the header)
