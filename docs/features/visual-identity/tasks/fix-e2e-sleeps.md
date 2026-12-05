---
id: T21
title: "Replace the fixed sleeps in the delayed-fonts e2e with font and frame readiness"
layer: "tests"
deps: []
blocks: []
acs: ["AC-04"]
files_hint: ["e2e/first-screen.spec.ts"]
owner: "developer"
estimate: "S"
source: "review-2026-12-05 F8"
status: "done"
step: "COMMIT"
---

# T21 — Replace the fixed sleeps in the delayed-fonts e2e with font and frame readiness

> Follow-up from the independent review: [review-2026-12-05.md](../_review/review-2026-12-05.md) F8 (verdict: Fix now). The finding there carries the cited lines and the failure scenario.

## What and why

The delayed-fonts e2e sleeps 2000 ms and 300 ms. Drop the long sleep and read CLS after `document.fonts.ready` plus two animation frames.

## Acceptance criteria

- AC-04 — [spec.md §5](../spec.md)

## Definition of Done

- [ ] first-screen.spec.ts has no waitForTimeout; CLS is read after document.fonts.ready and two animation frames
- [ ] `npm test`, `npm run lint`, `npm run typecheck` clean
