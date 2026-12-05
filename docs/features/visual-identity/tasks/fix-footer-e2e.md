---
id: T19
title: "Assert the footer brand name and delivery note on every locale page in e2e"
layer: "tests"
deps: []
blocks: []
acs: ["AC-03"]
files_hint: ["e2e/site-frame.spec.ts"]
owner: "developer"
estimate: "S"
source: "review-2026-12-05 F6"
status: "done"
step: "COMMIT"
---

# T19 — Assert the footer brand name and delivery note on every locale page in e2e

> Follow-up from the independent review: [review-2026-12-05.md](../_review/review-2026-12-05.md) F6 (verdict: Fix now). The finding there carries the cited lines and the failure scenario.

## What and why

The every-page e2e never asserts the footer's brand name or the locale's delivery note on /uk/ and /en/ pages. Add both to the PAGES loop.

## Acceptance criteria

- AC-03 — [spec.md §5](../spec.md)

## Definition of Done

- [ ] the PAGES e2e loop asserts footer brandName and the matching locale's Site.delivery
- [ ] `npm test`, `npm run lint`, `npm run typecheck` clean
