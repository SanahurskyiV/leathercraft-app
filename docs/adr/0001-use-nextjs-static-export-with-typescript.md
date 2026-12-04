---
status: Accepted
owner: "project developer"
reviewers: []
updated_at: "2026-12-04"
feature_size: "n/a (greenfield foundation)"
ticket: ""
---

# 0001 — Build the site with Next.js 16 as a fully static export in TypeScript

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** project developer (survey foundation session)

## Context

The project is an SEO-first catalog of leather goods (`docs/idea-brief.md`). The developer requires
React + Next. The site has no checkout and no user accounts, so pages change only when the catalog
changes. The developer also asked for the cheapest setup that has no obvious problems.

## Decision drivers

- SEO is a hard requirement: fully rendered HTML, fast first load, stable URLs.
- The stack constraint "React + Next" (idea brief §5).
- $0 running cost: no server or runtime to pay for or operate.
- The catalog changes rarely (owner edits), so a rebuild per edit is acceptable.

## Considered options

1. **Next.js static export (`output: 'export'`)**: every page prerendered to HTML at build time and served from a CDN.
2. **Next.js with a server runtime (SSR/ISR)**: pages rendered or revalidated on a server (Vercel, or OpenNext on Cloudflare Workers).
3. **Plain React SPA (Vite)**: client-side rendering. It is weak for SEO and was rejected by the SEO driver.

## Decision outcome

**Chosen:** option 1. Prerendered HTML is the best SEO baseline, it can be hosted for free on any
static host, and it removes every runtime cost and failure mode. TypeScript is strict throughout.

## Consequences

**Positive**
- Best possible crawlability and Core Web Vitals; the CDN serves plain files.
- Hosting is free and portable across static hosts (ADR-0003).

**Negative**
- No API routes, middleware, server actions or ISR. The root redirect and locale handling must work without middleware (ADR-0004).
- `next/image` optimization is unavailable, so images are optimized at build time (`next-image-export-optimizer`).
- Content changes go live only after a rebuild (about 1–3 minutes).

**Neutral**
- Adding server features later (forms, cart) means introducing Cloudflare Pages Functions or moving to a server runtime. That needs a new ADR, but the pages themselves stay.

## Links

- Idea brief: [[../idea-brief.md]] §5, §7
- Architecture map: [[../architecture-map.md]] §Stack
- Related ADR: [[0002-store-catalog-as-git-content-edited-via-sveltia-cms]], [[0003-host-on-cloudflare-pages-free-plan]], [[0004-use-locale-prefixed-urls-with-next-intl]]
