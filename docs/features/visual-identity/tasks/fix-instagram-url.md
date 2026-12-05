---
id: T22
title: "Build the Instagram profile and Direct URLs in one place"
layer: "ui"
deps: []
blocks: []
acs: ["AC-07"]
files_hint: ["src/lib/instagram.ts","src/components/site-header.tsx","src/features/catalog/components/direct-handoff.tsx"]
owner: "developer"
estimate: "S"
source: "review-2026-12-05 F9"
status: "done"
step: "COMMIT"
---

# T22 — Build the Instagram profile and Direct URLs in one place

> Follow-up from the independent review: [review-2026-12-05.md](../_review/review-2026-12-05.md) F9 (verdict: Fix now). The finding there carries the cited lines and the failure scenario.

## What and why

The profile URL is formatted in `site-header.tsx` and twice in `direct-handoff.tsx`. Move the profile and Direct URL builders to one module both import.

## Acceptance criteria

- AC-07 — [spec.md §5](../spec.md)

## Definition of Done

- [ ] SiteHeader and DirectHandoff take the profile/Direct URLs from one module; no other file formats an Instagram URL
- [ ] `npm test`, `npm run lint`, `npm run typecheck` clean
