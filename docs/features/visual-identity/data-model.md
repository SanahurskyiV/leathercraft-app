---
status: Draft
owner: "developer (Backend Lead)"
reviewers: ["Tech Lead"]
updated_at: "2026-12-04"
feature_size: "S"
---

# Data model — visual-identity

> **Inputs:** [spec](./spec.md) §5 (AC-07), §6.1 · [sad](./sad.md) §5, §6 (flows US-03, US-04, US-06 and the flags for later stages), §8 · repo [ADR-0002](../../adr/0002-store-catalog-as-git-content-edited-via-sveltia-cms.md) · [architecture map](../../architecture-map.md) §Datastores, §Migrations · [product-page data model](../product-page/data-model.md) · [glossary](../../../CONTEXT.md)

**No schema change.** This feature adds no entity, no key and no lookup. The repo has no database:
the persistence layer is JSON files in git (`content/**`), validated by zod in
`src/lib/content/schema.ts` and edited through Sveltia CMS (`public/admin/config.yml`). The SAD
confirms it (§6, flags for later stages): "No flow persists anything: every write in this feature is
a committed file". So **no SQL is staged**, and `docs/features/visual-identity/migrations/`
deliberately does not exist.

This document only records the one existing entity the feature reads, so that later stages do not
look for a schema change.

## ER diagram

```mermaid
erDiagram
    SITE_SETTINGS {
        string instagramHandle
        localized giftWrapping
    }
```

`SITE_SETTINGS` is a singleton file with no relations (defined by product-page). Products and
categories are not touched by this feature.

## Entities

### `site_settings` — `content/site.json` (existing, unchanged)

| Key | Type | Constraint | Use in this feature |
|---|---|---|---|
| `instagramHandle` | string | required, `^[A-Za-z0-9._]{1,30}$` | The single Instagram profile shown in the header and the footer and used by the Direct handoff (AC-07, SAD §8 "Brand identity data"). Never hard-coded |
| `giftWrapping` | Localized | required, `uk` non-blank | Not used by this feature |

**Aggregate root:** root (singleton).
**Access:** only through `getSiteSettings(locale)` in `src/lib/content/settings.ts` (CLAUDE.md
"Content access"). This includes the site-wide 404 (`src/app/not-found.tsx`, ADR-0004), which has
no locale: it calls the function with either locale, because `instagramHandle` is not localized.
A missing or invalid `site.json` fails the build, as today (SAD §8 "Error handling").

### Not entities

These are files the build reads, but they are not content and carry no zod schema:

- `messages/{uk,en}.json`, new `Site` namespace (brand name, profile label, delivery note, home
  link). These are UI strings, guarded by next-intl and the e2e checks, not by `schema.ts`.
- Brand tokens in `src/app/globals.css` and font files loaded through `src/app/fonts.ts`. They are
  code, guarded by the contrast and raw-value unit tests (SAD §10).
- The inline logo SVG (ADR-0002). It is markup in a component, not a content file.

## Indexes (lookups)

None added. The only read, "site settings" in flows US-03 and US-04, is the existing single-file
read of `content/site.json`.

## Schema change plan

None. `schema.ts`, `public/admin/config.yml` and the demo content stay as they are. The
`schema.test.ts` drift check needs no change.

## Test fixtures

None new. The existing `src/lib/content/__fixtures__/` site-settings fixtures cover the shape. The
e2e checks that the header, footer and Direct handoff show the same handle as `content/site.json`
(SAD §10) read the real demo file. No personal data is involved.
