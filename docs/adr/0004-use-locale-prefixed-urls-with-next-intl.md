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
