---
status: Accepted
owner: "project developer"
reviewers: []
updated_at: "2026-12-04"
feature_size: "n/a (greenfield foundation)"
ticket: ""
---

# 0002 — Store the catalog as JSON files in git, edited by the owner through Sveltia CMS

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** project developer (survey foundation session)

## Context

The business owner must add and update products (photos, prices, availability) in Ukrainian and
English without the developer (idea brief §5). The owner's technical skill is unknown. The site is a
static export (ADR-0001), so the content has to be available at build time. Budget: $0/month.

## Decision drivers

- The owner edits the catalog alone, through a form-based UI, in both UK and EN.
- $0/month, with no database or image-storage service to operate or outgrow.
- It must work with a static export.
- A prototype on demo data comes first, so demo content must be trivial to create.

## Considered options

1. **Git-based content + Sveltia CMS**: JSON files and images in the repo. Sveltia's static admin SPA at `/admin` commits through the GitHub API, and it has native per-field i18n.
2. **Payload CMS 3 embedded in Next.js + SQLite/Turso or Postgres**: a full admin with its own login and instant edits. It needs a server runtime, a database and image storage, which means three services with their own free-tier limits.
3. **Sanity (hosted headless CMS)**: an excellent editor and image CDN with no infrastructure, but it depends on a third-party SaaS and its free-tier limits.
4. **Keystatic**: git-based and React-native, but GitHub mode needs server API routes, so it does not fit a pure static export.

## Decision outcome

**Chosen:** option 1. It is the only option with zero services and zero cost that still gives the
owner a browser-based form editor with built-in UK/EN fields. The developer chose it explicitly
over option 2 after the budget constraint was stated.

## Consequences

**Positive**
- $0 and nothing to operate. Every content change is versioned and reversible in git history.
- Demo data for the prototype is just committed JSON files.
- zod schemas validate content at build time, so broken content never ships.

**Negative**
- The owner needs a GitHub account, and sign-in needs a small free Cloudflare Worker OAuth relay.
- Edits appear on the site only after a rebuild (about 1–3 minutes).
- Images in git grow the repo. That is fine for tens to hundreds of products. Revisit at about 1 GB.
- The CMS collection config (`public/admin/config.yml`) duplicates the zod schema and must be kept in sync. A test checks for drift.

**Neutral**
- There is no database, so the `data-model` stage applies to content schemas, not SQL migrations.
- Migrating to a DB-backed CMS later is a content import from JSON. It is moderate work and needs no rewrite of pages that use `src/lib/content/`.

## Links

- Idea brief: [[../idea-brief.md]] §3, §5, §6 risk 1–2
- Architecture map: [[../architecture-map.md]] §Datastores, §Conventions
- Related ADR: [[0001-use-nextjs-static-export-with-typescript]]
