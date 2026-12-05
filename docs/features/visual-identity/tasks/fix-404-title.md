---
id: T17
title: "Give the site-wide 404 a bilingual title from the message files"
layer: "ui"
deps: []
blocks: []
acs: ["AC-05"]
files_hint: ["src/app/not-found.tsx","e2e/site-frame.spec.ts"]
owner: "developer"
estimate: "S"
source: "review-2026-12-05 F4"
status: "done"
step: "COMMIT"
---

# T17 — Give the site-wide 404 a bilingual title from the message files

> Follow-up from the independent review: [review-2026-12-05.md](../_review/review-2026-12-05.md) F4 (verdict: Fix now). The finding there carries the cited lines and the failure scenario.

## What and why

`src/app/not-found.tsx` exports no metadata, so out/404.html has no `<title>` (WCAG 2.4.2) and accessibility sits exactly at 0.95. Export `metadata` with a title built from both message files and `robots: { index: false }`.

## Acceptance criteria

- AC-05 — [spec.md §5](../spec.md)

## Definition of Done

- [ ] the built out/404.html has a non-empty <title> built from both message files and robots noindex; e2e asserts it
- [ ] `npm test`, `npm run lint`, `npm run typecheck` clean
