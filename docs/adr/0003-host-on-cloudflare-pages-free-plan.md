---
status: Accepted
owner: "project developer"
reviewers: []
updated_at: "2026-12-04"
feature_size: "n/a (greenfield foundation)"
ticket: ""
---

# 0003 — Host the static site on the Cloudflare Pages free plan

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** project developer (survey foundation session)

## Context

The site is a static export (ADR-0001) for a real business, so the host's terms must allow
commercial use. The developer asked for the cheapest option with no obvious problems. The final
hosting and domain budget is still open with the business owner (idea brief §8).

## Decision drivers

- $0/month, and commercial use must be allowed.
- Builds run automatically on every push, because owner edits through the CMS are git commits.
- It must be able to host the small OAuth relay Worker for the CMS sign-in (ADR-0002).

## Considered options

1. **Cloudflare Pages (free)**: commercial use allowed, unlimited bandwidth, 500 builds/month, git-triggered builds, and Workers on the same account.
2. **Vercel Hobby (free)**: excellent for Next.js, but its terms forbid commercial use. Pro costs $20/month.
3. **Netlify (free)**: commercial use allowed, but the free plan is credit-based with tighter bandwidth and build limits.
4. **GitHub Pages**: free, but no per-path redirects/headers configuration and no place for the OAuth relay.

## Decision outcome

**Chosen:** option 1. It is the only free option that allows commercial use, has unlimited bandwidth
and can also host the CMS OAuth relay on the same account.

## Consequences

**Positive**
- $0 apart from the domain. The global CDN is good for page speed and SEO.
- `public/_redirects` and `public/_headers` handle the root locale redirect and caching.

**Negative**
- 500 builds/month cap, which a very active editing day could approach. Batch edits if needed.

**Neutral**
- A static export is portable, so moving to another static host is a config change, not a rewrite.

## Links

- Idea brief: [[../idea-brief.md]] §8 (domain, hosting, budget)
- Architecture map: [[../architecture-map.md]] §Stack, §Constraints
- Related ADR: [[0001-use-nextjs-static-export-with-typescript]], [[0002-store-catalog-as-git-content-edited-via-sveltia-cms]]
