---
status: Accepted
owner: "project developer"
reviewers: []
updated_at: "2026-12-04"
feature_size: "n/a (greenfield foundation)"
ticket: ""
---

# 0004 — Use locale-prefixed URLs (/uk/…, /en/…) with next-intl

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** project developer (survey foundation session)

## Context

The site is Ukrainian-first with an English translation and a language switcher (idea brief §5).
Once search engines index the URL structure, changing it costs rankings, so it is hard to reverse.
A static export has no middleware for locale detection (ADR-0001).

## Decision drivers

- SEO: every language version needs its own crawlable URL plus `hreflang` alternates.
- It must work in a static export with no middleware.
- Ukrainian is the primary language.

## Considered options

1. **Prefix every locale (`/uk/…`, `/en/…`)**, with `/` redirected to `/uk/` at the CDN. This is symmetric and works fully static.
2. **Unprefixed default (`/…` = UK, `/en/…`)**: shorter UK URLs, but next-intl needs middleware for it, which a static export lacks.
3. **Separate domains or subdomains per language**: more cost and setup for no benefit at this scale.

## Decision outcome

**Chosen:** option 1. It is the only option that is fully static. It gives each language a clean,
crawlable URL tree and makes `hreflang` and sitemaps trivial. Slugs are shared across locales
(latin kebab-case), so switching language maps 1:1.

## Consequences

**Positive**
- Clear `hreflang` pairs and one sitemap with both locales. `x-default` points to `/uk/`.
- `generateStaticParams` simply enumerates locale × slug.

**Negative**
- UK URLs carry a `/uk` prefix.
- Slugs are latin and identical in both languages, so there are no Cyrillic URL keywords. That is a small SEO trade-off for simplicity.

**Neutral**
- Adding a third locale is adding an entry to `src/i18n/routing.ts` plus messages and content fields.

## Links

- Idea brief: [[../idea-brief.md]] §5
- Architecture map: [[../architecture-map.md]] §Conventions (i18n, SEO)
- Related ADR: [[0001-use-nextjs-static-export-with-typescript]]

## Amendment 2026-12-05: Ukrainian pages live under `/ua/`

**Why.** The owner pointed out that visitors read `/uk/` as the United Kingdom. Ukrainian
customers expect `ua`, the country's code, which they know from `.ua` and «UA».

**Decision.** Only the URL segment changes. Ukrainian pages are served at `/ua/…` and English
stays at `/en/…`. The locale code stays `uk` everywhere else: `<html lang>`, `hreflang`,
`og:locale` (`uk_UA`), `messages/uk.json` and the `{ uk, en }` content fields. `uk` is the
ISO 639-1 code of the Ukrainian language, while `ua` is a country code, and `hreflang="ua"` is not
a valid language tag, so search engines would ignore it.

**How.** In `src/i18n/routing.ts`, `localePrefix: { mode: "always", prefixes: { uk: "/ua", en: "/en" } }`
makes next-intl's `Link` write `/ua/…`. The static export's `[locale]` folder holds the segment
(`LOCALE_SEGMENTS`), so routes map it back with `routeLocale()` / `localeFromSegment()`, and
absolute URLs come from `localeRoot()` in `src/lib/site.ts`. `public/_redirects` sends `/` to
`/ua/` (302), plus `/uk` and `/uk/*` to the same page under `/ua/` (301), so links already shared
and pages already indexed keep working. `x-default` now points to `/ua/`.

**Consequence.** No page is built under `/uk/` any more. A new route reads its locale with
`routeLocale()`, never by casting `params.locale`. `src/i18n/routing.test.ts` and
`e2e/language-switcher.spec.ts` pin the mapping and the redirects.
